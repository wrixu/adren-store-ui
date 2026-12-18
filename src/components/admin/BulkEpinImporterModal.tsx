"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  PackageCheck,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_INPUT_CLS,
  ADMIN_SUBCARD_CLS,
  AdminModal,
} from "@/components/admin/AdminUi";
import {
  adminBulkImportBulkEpinAction,
  adminFetchBulkEpinOffersAction,
  adminSearchBulkEpinImporterAction,
  adminSyncBulkEpinPricesAction,
  type ImporterCatalogItem,
} from "@/lib/actions/admin";
import type { AdminProductItem } from "@/lib/data/admin";
import { normalizeBulkEpinMeta } from "@/lib/suppliers/bulkepin";
import {
  computeMarkedUpPrice,
  mapSupplierFieldsToStoreFields,
} from "@/lib/suppliers/pricing";
import type {
  SupplierMarkupRule,
  SupplierMetaConfig,
  SupplierOfferOption,
} from "@/lib/suppliers/types";
import type { DeliveryType, StoreCategory } from "@/types/store";

type ImporterFilterTab = "all" | "topups" | "giftcards" | "gamekeys" | "telegram";

const FILTER_TABS: Array<{
  id: ImporterFilterTab;
  labelAr: string;
  labelEn: string;
}> = [
  { id: "all", labelAr: "الكل", labelEn: "All" },
  { id: "topups", labelAr: "شحن ألعاب", labelEn: "Top-Ups" },
  { id: "giftcards", labelAr: "بطاقات رقمية", labelEn: "Gift Cards" },
  { id: "gamekeys", labelAr: "مفاتيح ألعاب", labelEn: "Game Keys" },
  { id: "telegram", labelAr: "تيليجرام", labelEn: "Telegram" },
];

interface DraftOfferRow {
  rowKey: string;
  offer: SupplierOfferOption;
  selected: boolean;
  labelAr: string;
  labelEn: string;
  costUsd: number;
  priceUsd: string;
  customEditedPrice: boolean;
  alreadyLinked: boolean;
}

function getOfferRowSignature(
  productKey: string,
  fixedParams?: Record<string, unknown>
): string {
  const sorted = Object.entries(fixedParams || {})
    .filter(([, v]) => v !== undefined && v !== null)
    .sort(([a], [b]) => a.localeCompare(b));
  return `${productKey.trim()}::${JSON.stringify(sorted)}`;
}

export function BulkEpinImporterModal({
  onClose,
  categories,
  products,
}: {
  onClose: () => void;
  categories: StoreCategory[];
  products: AdminProductItem[];
}) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [step, setStep] = useState<1 | 2>(1);
  const [filterTab, setFilterTab] = useState<ImporterFilterTab>("all");
  const [search, setSearch] = useState("");
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogItems, setCatalogItems] = useState<ImporterCatalogItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 2 state
  const [pickedProduct, setPickedProduct] = useState<ImporterCatalogItem | null>(
    null
  );
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [targetMode, setTargetMode] = useState<"new" | "existing">("new");
  const [existingProductId, setExistingProductId] = useState(
    products[0]?.id || ""
  );
  const [newNameAr, setNewNameAr] = useState("");
  const [newNameEn, setNewNameEn] = useState("");
  const [newCategoryId, setNewCategoryId] = useState(categories[0]?.id || "");

  const [markupType, setMarkupType] = useState<"percent" | "fixed">("percent");
  const [markupValue, setMarkupValue] = useState("12");
  const [rounding, setRounding] = useState<"none" | "99" | "95">("none");

  const [offerRows, setOfferRows] = useState<DraftOfferRow[]>([]);
  const [importing, setImporting] = useState(false);

  const markupRule: SupplierMarkupRule = useMemo(
    () => ({
      markup_type: markupType,
      markup_value: Number(markupValue || 0),
      rounding,
    }),
    [markupType, markupValue, rounding]
  );

  // Fetch Step 1 catalog on filterTab change
  useEffect(() => {
    let cancelled = false;
    async function run() {
      const res = await adminSearchBulkEpinImporterAction(filterTab, "", lang);
      if (cancelled) return;
      if (!res.ok) {
        setErrorMsg(res.error);
        setCatalogItems([]);
      } else {
        setErrorMsg(null);
        setCatalogItems(res.items);
      }
      setLoadingCatalog(false);
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [filterTab, lang]);

  const handleManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoadingCatalog(true);
    try {
      const res = await adminSearchBulkEpinImporterAction(filterTab, search, lang);
      if (!res.ok) {
        setErrorMsg(res.error);
        setCatalogItems([]);
      } else {
        setCatalogItems(res.items);
      }
    } finally {
      setLoadingCatalog(false);
    }
  };

  // Existing signatures when targeting an existing store product
  const existingSignatures = useMemo(() => {
    if (targetMode !== "existing" || !existingProductId) {
      return new Set<string>();
    }
    const target = products.find((p) => p.id === existingProductId);
    if (!target) return new Set<string>();
    const set = new Set<string>();
    for (const pkg of target.packages) {
      if (pkg.supplier_product_id) {
        const meta = normalizeBulkEpinMeta(
          pkg.supplier_product_id,
          pkg.supplier_meta
        );
        set.add(
          getOfferRowSignature(pkg.supplier_product_id, meta.fixed_params)
        );
      }
    }
    return set;
  }, [targetMode, existingProductId, products]);

  // Suggest best matching store category for picked Bulk Epin product
  const pickDefaultCategoryId = (item: ImporterCatalogItem): string => {
    const bySlug = (slug: string) =>
      categories.find((c) => c.slug === slug)?.id;
    if (
      item.orderKind === "telegram-stars" ||
      item.orderKind === "telegram-premium"
    ) {
      return bySlug("telegram") || categories[0]?.id || "";
    }
    if (item.orderKind === "giftcards" || item.orderKind === "gamekeys") {
      if (/chatgpt|adobe|netflix|spotify|capcut/i.test(item.name)) {
        return bySlug("apps_ai") || bySlug("gift_cards") || categories[0]?.id || "";
      }
      return bySlug("gift_cards") || categories[0]?.id || "";
    }
    if (/capcut/i.test(item.name)) {
      return bySlug("apps_ai") || categories[0]?.id || "";
    }
    if (/bigo/i.test(item.name)) {
      return bySlug("social") || bySlug("games_id") || categories[0]?.id || "";
    }
    return bySlug("games_id") || categories[0]?.id || "";
  };

  const handlePickProduct = async (item: ImporterCatalogItem) => {
    setPickedProduct(item);
    setNewNameAr(item.name);
    setNewNameEn(item.name);
    setNewCategoryId(pickDefaultCategoryId(item));

    // Try auto-matching an existing store product if name looks similar
    const matchedExisting = products.find(
      (p) =>
        p.name_en.toLowerCase().includes(item.name.split("(")[0].trim().toLowerCase()) ||
        item.name.toLowerCase().includes(p.slug.replace(/-/g, " "))
    );
    if (matchedExisting) {
      setExistingProductId(matchedExisting.id);
    }

    setStep(2);
    setLoadingOffers(true);
    setErrorMsg(null);
    try {
      const res = await adminFetchBulkEpinOffersAction(
        item.orderKind,
        item.id,
        lang
      );
      if (!res.ok) {
        setErrorMsg(res.error);
        setOfferRows([]);
        return;
      }

      const initialRule: SupplierMarkupRule = {
        markup_type: markupType,
        markup_value: Number(markupValue || 12),
        rounding,
      };

      setOfferRows(
        [...res.offers]
          .filter((o) => o.priceUsd > 0)
          .sort((a, b) => a.priceUsd - b.priceUsd)
          .map((o, idx) => {
            const calc = computeMarkedUpPrice(o.priceUsd, initialRule);
            return {
              rowKey: `${o.kind}-${o.productKey}-${idx}`,
              offer: o,
              selected: true,
              labelAr: o.name,
              labelEn: o.name,
              costUsd: o.priceUsd,
              priceUsd: calc > 0 ? calc.toFixed(calc < 0.1 ? 4 : 2) : "",
              customEditedPrice: false,
              alreadyLinked: false,
            };
          })
      );
    } finally {
      setLoadingOffers(false);
    }
  };

  const recalculateAllPrices = (rule: SupplierMarkupRule) => {
    setOfferRows((prev) =>
      prev.map((row) => {
        if (row.customEditedPrice) return row;
        const calc = computeMarkedUpPrice(row.costUsd, rule);
        return {
          ...row,
          priceUsd: calc > 0 ? calc.toFixed(calc < 0.1 ? 4 : 2) : row.priceUsd,
        };
      })
    );
  };

  const allDetectedFields = useMemo(() => {
    const firstWithFields = offerRows.find(
      (r) => r.offer.requiredFields.length > 0
    );
    return mapSupplierFieldsToStoreFields(
      firstWithFields?.offer.requiredFields || []
    );
  }, [offerRows]);

  const rowsWithDupFlag = useMemo(
    () =>
      offerRows.map((row) => {
        const sig = getOfferRowSignature(
          row.offer.productKey,
          row.offer.fixedParams
        );
        return {
          ...row,
          alreadyLinked: existingSignatures.has(sig),
        };
      }),
    [offerRows, existingSignatures]
  );

  const selectedCount = rowsWithDupFlag.filter((r) => r.selected).length;
  const allSelected =
    rowsWithDupFlag.length > 0 && rowsWithDupFlag.every((r) => r.selected);

  const handleConfirmImport = async () => {
    if (!pickedProduct) return;
    const chosen = rowsWithDupFlag.filter((r) => r.selected);
    if (chosen.length === 0) {
      showToast(
        isAr
          ? "اختر باقة واحدة على الأقل للاستيراد."
          : "Select at least one offer to import.",
        "error"
      );
      return;
    }

    const deliveryType: DeliveryType =
      pickedProduct.orderKind === "giftcards" ||
      pickedProduct.orderKind === "gamekeys"
        ? "digital_code"
        : "id_topup";

    setImporting(true);
    try {
      const res = await adminBulkImportBulkEpinAction(
        {
          target:
            targetMode === "new"
              ? {
                  mode: "new",
                  categoryId: newCategoryId,
                  nameAr: newNameAr.trim() || pickedProduct.name,
                  nameEn: newNameEn.trim() || pickedProduct.name,
                  subtitleAr:
                    deliveryType === "digital_code"
                      ? "كود رقمي أصلي بتسليم فوري 24/7"
                      : "شحن مباشر آلي 24/7 عبر Bulk Epin",
                  subtitleEn:
                    deliveryType === "digital_code"
                      ? "Instant digital key 24/7"
                      : "Automated instant delivery 24/7",
                  imageUrl: pickedProduct.imageUrl || "",
                  deliveryType,
                  customFields: allDetectedFields.customFields,
                }
              : {
                  mode: "existing",
                  productId: existingProductId,
                  fallbackCustomFields: allDetectedFields.customFields,
                },
          markupRule,
          offers: chosen.map((row) => {
            const { paramsMap } = mapSupplierFieldsToStoreFields(
              row.offer.requiredFields
            );
            const meta: SupplierMetaConfig = {
              kind: row.offer.kind,
              product_key: row.offer.productKey,
              parent_id: row.offer.parentId,
              offer_name: row.offer.name,
              required_fields: row.offer.requiredFields,
              fixed_params: row.offer.fixedParams,
              params_map:
                Object.keys(paramsMap).length > 0 ? paramsMap : undefined,
              markup_rule: markupRule,
            };
            return {
              supplierProductId: row.offer.productKey,
              labelAr: row.labelAr,
              labelEn: row.labelEn,
              costUsd: row.costUsd,
              priceUsd: Number(row.priceUsd || 0),
              supplierMeta: meta,
            };
          }),
        },
        lang
      );

      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }

      router.refresh();
      onClose();
      showToast(
        isAr
          ? `تم استيراد ${res.createdCount} باقة${
              res.updatedCount > 0 ? ` وتحديث ${res.updatedCount}` : ""
            } بنجاح`
          : `Imported ${res.createdCount} package(s)${
              res.updatedCount > 0 ? `, updated ${res.updatedCount}` : ""
            }`
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <AdminModal
      open
      onClose={onClose}
      maxWidthClass="max-w-5xl"
      title={
        step === 1
          ? isAr
            ? "استيراد سريع من Bulk Epin — الخطوة 1: اختر المنتج"
            : "Bulk Epin One-Click Importer — Step 1: Pick Product"
          : isAr
            ? `استيراد الباقات: ${pickedProduct?.name || ""}`
            : `Import Packages: ${pickedProduct?.name || ""}`
      }
      subtitle={
        step === 1
          ? isAr
            ? "تصفح منتجات Bulk Epin الحية واختر منتجاً لاستيراد باقاته دفعة واحدة."
            : "Browse live Bulk Epin catalog to import a full product and its packages in one click."
          : isAr
            ? "حدّد هامش الربح التلقائي وموضع الحفظ ثم استورد جميع الباقات المختارة."
            : "Set profit markup rule, map to store product, and import all checked offers."
      }
    >
      {errorMsg && (
        <div className="mb-4 rounded-xl border border-rose-500/35 bg-rose-500/12 px-4 py-3 text-[13px] text-rose-200">
          {errorMsg}
        </div>
      )}

      {step === 1 ? (
        <div className="space-y-4">
          {/* Kind Filter Tabs + Search */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap gap-1.5">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setLoadingCatalog(true);
                    setFilterTab(tab.id);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                    filterTab === tab.id
                      ? "border-emerald-500 bg-emerald-500 text-[#052E16]"
                      : "border-[#243044] bg-[#182234] text-[#94A3B8] hover:text-[#E5EDF7]"
                  }`}
                >
                  {isAr ? tab.labelAr : tab.labelEn}
                </button>
              ))}
            </div>

            <form onSubmit={handleManualSearch} className="flex gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isAr ? "ابحث (PUBG, PlayStation, Steam)..." : "Search products..."}
                  className={`${ADMIN_INPUT_CLS} ps-9`}
                />
              </div>
              <button
                type="submit"
                disabled={loadingCatalog}
                className={ADMIN_BTN_PRIMARY_CLS}
              >
                {loadingCatalog ? "..." : isAr ? "بحث" : "Search"}
              </button>
            </form>
          </div>

          {/* Product Grid */}
          {loadingCatalog ? (
            <div className="py-16 flex items-center justify-center gap-2 text-[13px] text-[#94A3B8]">
              <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
              <span>{isAr ? "جاري جلب كتالوج Bulk Epin الحي..." : "Loading live catalog..."}</span>
            </div>
          ) : catalogItems.length === 0 ? (
            <p className="py-14 text-center text-[13px] text-[#64748B]">
              {isAr ? "لا توجد منتجات مطابقة لبحثك." : "No matching products found."}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[55vh] overflow-y-auto pe-1">
              {catalogItems.map((item) => (
                <button
                  key={`${item.orderKind}-${item.id}`}
                  type="button"
                  onClick={() => void handlePickProduct(item)}
                  className={`${ADMIN_SUBCARD_CLS} hover:border-emerald-500/50 hover:bg-[#1E293B] p-3 text-start transition-colors flex items-center gap-3`}
                >
                  <div className="w-11 h-11 rounded-xl border border-[#243044] bg-[#111827] flex items-center justify-center shrink-0 overflow-hidden">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Zap className="w-4 h-4 text-emerald-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold text-[#E5EDF7] truncate">
                      {item.name}
                    </p>
                    <p dir="ltr" className="text-[11px] font-mono text-[#94A3B8] truncate">
                      {item.orderKind} · {item.id}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={ADMIN_BTN_SECONDARY_CLS}
            >
              {isAr ? (
                <ArrowRight className="w-4 h-4" />
              ) : (
                <ArrowLeft className="w-4 h-4" />
              )}
              <span>{isAr ? "العودة لقائمة المنتجات" : "Back to Products"}</span>
            </button>

            {allDetectedFields.customFields.length > 0 && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[12px] text-emerald-300 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isAr ? "حقول مكتشفة:" : "Auto fields:"}{" "}
                  {allDetectedFields.customFields
                    .map((f) => (isAr ? f.label_ar : f.label_en))
                    .join(" + ")}
                </span>
              </div>
            )}
          </div>

          {/* Target Product + Global Markup Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Target Store Product */}
            <div className={`${ADMIN_SUBCARD_CLS} p-4 space-y-3`}>
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#243044] bg-[#111827] p-1">
                <button
                  type="button"
                  onClick={() => setTargetMode("new")}
                  className={`rounded-lg py-2 px-2 text-[12px] font-bold transition-colors ${
                    targetMode === "new"
                      ? "bg-emerald-500 text-[#052E16]"
                      : "text-[#94A3B8] hover:text-[#E5EDF7]"
                  }`}
                >
                  {isAr ? "إنشاء منتج جديد" : "Create New Product"}
                </button>
                <button
                  type="button"
                  disabled={products.length === 0}
                  onClick={() => setTargetMode("existing")}
                  className={`rounded-lg py-2 px-2 text-[12px] font-bold transition-colors disabled:opacity-40 ${
                    targetMode === "existing"
                      ? "bg-emerald-500 text-[#052E16]"
                      : "text-[#94A3B8] hover:text-[#E5EDF7]"
                  }`}
                >
                  {isAr ? "ربط بمنتج موجود" : "Link Existing Product"}
                </button>
              </div>

              {targetMode === "new" ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newNameAr}
                      onChange={(e) => setNewNameAr(e.target.value)}
                      placeholder={isAr ? "الاسم بالعربية" : "Arabic Name"}
                      className={ADMIN_INPUT_CLS}
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={newNameEn}
                      onChange={(e) => setNewNameEn(e.target.value)}
                      placeholder="English Name"
                      className={ADMIN_INPUT_CLS}
                    />
                  </div>
                  <select
                    value={newCategoryId}
                    onChange={(e) => setNewCategoryId(e.target.value)}
                    className={ADMIN_INPUT_CLS}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isAr ? c.name_ar : c.name_en}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-[12px] text-[#94A3B8] block">
                    {isAr ? "اختر المنتج المستهدف" : "Target Store Product"}
                  </label>
                  <select
                    value={existingProductId}
                    onChange={(e) => setExistingProductId(e.target.value)}
                    className={ADMIN_INPUT_CLS}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {isAr ? p.name_ar : p.name_en} ({p.packages.length})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Global Profit Rule */}
            <div className={`${ADMIN_SUBCARD_CLS} p-4 space-y-3`}>
              <p className="text-[13px] font-bold text-emerald-300">
                {isAr ? "قاعدة الربح التلقائية" : "Auto Markup Rule"}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#243044] bg-[#111827] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMarkupType("percent");
                      const nextVal = "12";
                      setMarkupValue(nextVal);
                      recalculateAllPrices({
                        markup_type: "percent",
                        markup_value: Number(nextVal),
                        rounding,
                      });
                    }}
                    className={`rounded-lg py-1.5 text-[12px] font-bold ${
                      markupType === "percent"
                        ? "bg-emerald-500 text-[#052E16]"
                        : "text-[#94A3B8]"
                    }`}
                  >
                    %
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMarkupType("fixed");
                      const nextVal = "0.50";
                      setMarkupValue(nextVal);
                      recalculateAllPrices({
                        markup_type: "fixed",
                        markup_value: Number(nextVal),
                        rounding,
                      });
                    }}
                    className={`rounded-lg py-1.5 text-[12px] font-bold ${
                      markupType === "fixed"
                        ? "bg-emerald-500 text-[#052E16]"
                        : "text-[#94A3B8]"
                    }`}
                  >
                    +$
                  </button>
                </div>

                <input
                  type="number"
                  step="0.01"
                  min="0"
                  dir="ltr"
                  value={markupValue}
                  onChange={(e) => {
                    setMarkupValue(e.target.value);
                    recalculateAllPrices({
                      markup_type: markupType,
                      markup_value: Number(e.target.value || 0),
                      rounding,
                    });
                  }}
                  className={`${ADMIN_INPUT_CLS} font-mono`}
                />

                <select
                  value={rounding}
                  onChange={(e) => {
                    const nextR = e.target.value as "none" | "99" | "95";
                    setRounding(nextR);
                    recalculateAllPrices({
                      markup_type: markupType,
                      markup_value: Number(markupValue || 0),
                      rounding: nextR,
                    });
                  }}
                  className={ADMIN_INPUT_CLS}
                >
                  <option value="none">
                    {isAr ? "دقيق (مثال $1.12)" : "Exact ($1.12)"}
                  </option>
                  <option value="99">
                    {isAr ? "تقريب لـ .99" : "Round to .99"}
                  </option>
                  <option value="95">
                    {isAr ? "تقريب لـ .95" : "Round to .95"}
                  </option>
                </select>
              </div>
            </div>
          </div>

          {/* Offers Checklist Table */}
          <div className="rounded-2xl border border-[#243044] bg-[#0B0F17] overflow-hidden">
            {loadingOffers ? (
              <div className="py-12 flex items-center justify-center gap-2 text-[13px] text-[#94A3B8]">
                <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
                <span>{isAr ? "جاري جلب الباقات والأسعار الحية..." : "Loading live offers..."}</span>
              </div>
            ) : rowsWithDupFlag.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-[#64748B]">
                {isAr ? "لم ترجع أي عروض مسعرة لهذا المنتج." : "No priced offers returned."}
              </p>
            ) : (
              <div className="max-h-[42vh] overflow-y-auto overflow-x-auto">
                <table className="w-full text-[13px]">
                  <thead className="sticky top-0 bg-[#131B29] border-b border-[#243044] text-[#94A3B8] z-10">
                    <tr>
                      <th className="py-2.5 px-3 text-start w-10">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={(e) =>
                            setOfferRows((prev) =>
                              prev.map((r) => ({
                                ...r,
                                selected: e.target.checked,
                              }))
                            )
                          }
                          className="accent-emerald-500 w-4 h-4"
                        />
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">
                        {isAr ? "اسم الباقة" : "Package Name"}
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">
                        {isAr ? "تكلفة Bulk Epin ($)" : "Bulk Epin Cost ($)"}
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">
                        {isAr ? "سعر البيع المحسوب ($)" : "Selling Price ($)"}
                      </th>
                      <th className="py-2.5 px-3 text-end font-semibold">
                        {isAr ? "صافي الربح" : "Net Profit"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#243044]/70">
                    {rowsWithDupFlag.map((row) => {
                      const sellNum = Number(row.priceUsd || 0);
                      const profit = sellNum - row.costUsd;
                      const pct =
                        row.costUsd > 0 ? (profit / row.costUsd) * 100 : 0;

                      return (
                        <tr
                          key={row.rowKey}
                          className={
                            row.selected ? "bg-[#111827]/70" : "opacity-55"
                          }
                        >
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={row.selected}
                              onChange={(e) =>
                                setOfferRows((prev) =>
                                  prev.map((item) =>
                                    item.rowKey === row.rowKey
                                      ? { ...item, selected: e.target.checked }
                                      : item
                                  )
                                )
                              }
                              className="accent-emerald-500 w-4 h-4"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <input
                                type="text"
                                value={row.labelAr}
                                onChange={(e) =>
                                  setOfferRows((prev) =>
                                    prev.map((item) =>
                                      item.rowKey === row.rowKey
                                        ? {
                                            ...item,
                                            labelAr: e.target.value,
                                            labelEn: e.target.value,
                                          }
                                        : item
                                    )
                                  )
                                }
                                className="w-full min-w-[160px] rounded-lg border border-[#243044] bg-[#182234] px-2.5 py-1.5 text-[12px] text-[#E5EDF7]"
                              />
                              {row.alreadyLinked && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                  <Check className="w-3 h-3" />
                                  <span>
                                    {isAr ? "مرتبط مسبقاً (تحديث)" : "Linked (Update)"}
                                  </span>
                                </span>
                              )}
                            </div>
                          </td>
                          <td
                            dir="ltr"
                            className="py-2.5 px-3 font-mono text-[#94A3B8] tabular-nums"
                          >
                            ${row.costUsd.toFixed(4)}
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="number"
                              step="0.0001"
                              dir="ltr"
                              value={row.priceUsd}
                              onChange={(e) =>
                                setOfferRows((prev) =>
                                  prev.map((item) =>
                                    item.rowKey === row.rowKey
                                      ? {
                                          ...item,
                                          priceUsd: e.target.value,
                                          customEditedPrice: true,
                                        }
                                      : item
                                  )
                                )
                              }
                              className="w-28 rounded-lg border border-[#243044] bg-[#182234] px-2.5 py-1.5 text-[12px] font-mono text-[#E5EDF7]"
                            />
                          </td>
                          <td
                            dir="ltr"
                            className="py-2.5 px-3 text-end font-mono tabular-nums"
                          >
                            <span
                              className={`font-semibold ${
                                profit > 0 ? "text-emerald-400" : "text-rose-400"
                              }`}
                            >
                              {profit >= 0 ? "+" : ""}${profit.toFixed(2)} (
                              {pct.toFixed(1)}%)
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#243044]">
            <span className="text-[13px] text-[#94A3B8]">
              {isAr
                ? `الباقات المحددة للاستيراد: ${selectedCount}`
                : `Selected packages: ${selectedCount}`}
            </span>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className={ADMIN_BTN_SECONDARY_CLS}
              >
                {isAr ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={importing || selectedCount === 0}
                onClick={() => void handleConfirmImport()}
                className={ADMIN_BTN_PRIMARY_CLS}
              >
                {importing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PackageCheck className="w-4 h-4" />
                )}
                <span>
                  {isAr
                    ? `استيراد الباقات المحددة (${selectedCount})`
                    : `Import Selected (${selectedCount})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminModal>
  );
}

export function SyncPricesConfirmModal({
  open,
  onClose,
  onComplete,
}: {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
}) {
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";
  const [autoUpdateSelling, setAutoUpdateSelling] = useState(true);
  const [fallbackMarkup, setFallbackMarkup] = useState("12");
  const [syncing, setSyncing] = useState(false);

  const handleRun = async () => {
    setSyncing(true);
    try {
      const res = await adminSyncBulkEpinPricesAction(
        {
          autoUpdateSellingPrice: autoUpdateSelling,
          defaultMarkupPercent: Number(fallbackMarkup || 12),
        },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      onComplete();
      onClose();
      showToast(
        isAr
          ? `تم تحديث ${res.updatedCount} باقة — ${res.lossCount} باقات بخسارة`
          : `Updated ${res.updatedCount} package(s) — ${res.lossCount} at loss`,
        res.lossCount > 0 ? "error" : "success"
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      maxWidthClass="max-w-md"
      title={isAr ? "مزامنة أسعار Bulk Epin الحية" : "Sync Live Bulk Epin Prices"}
      subtitle={
        isAr
          ? "فحص التكلفة الحية لجميع الباقات المرتبطة وتحديث هوامش الربح."
          : "Fetch latest live costs from Bulk Epin across all linked packages."
      }
    >
      <div className="space-y-4">
        <label className="flex items-start gap-2.5 text-[13px] text-[#E5EDF7] cursor-pointer rounded-xl border border-[#243044] bg-[#182234] p-3.5">
          <input
            type="checkbox"
            checked={autoUpdateSelling}
            onChange={(e) => setAutoUpdateSelling(e.target.checked)}
            className="accent-emerald-500 w-4 h-4 mt-0.5"
          />
          <div>
            <span className="font-semibold block">
              {isAr
                ? "تحديث أسعار البيع تلقائياً للحفاظ على هامش الربح"
                : "Auto-adjust selling prices to preserve profit margin"}
            </span>
            <span className="text-[12px] text-[#94A3B8]">
              {isAr
                ? "تستخدم قاعدة الربح المحفوظة لكل باقة (أو النسبة الاحتياطية أدناه)."
                : "Uses saved markup rule per package (or fallback % below)."}
            </span>
          </div>
        </label>

        {autoUpdateSelling && (
          <div className="space-y-1.5">
            <label className="text-[12px] text-[#94A3B8] block">
              {isAr
                ? "نسبة الربح الاحتياطية للباقات بدون قاعدة محفوظة (%)"
                : "Fallback Markup %"}
            </label>
            <input
              type="number"
              min="1"
              step="0.5"
              dir="ltr"
              value={fallbackMarkup}
              onChange={(e) => setFallbackMarkup(e.target.value)}
              className={`${ADMIN_INPUT_CLS} font-mono`}
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={ADMIN_BTN_SECONDARY_CLS}
          >
            {isAr ? "إلغاء" : "Cancel"}
          </button>
          <button
            type="button"
            disabled={syncing}
            onClick={() => void handleRun()}
            className={ADMIN_BTN_PRIMARY_CLS}
          >
            {syncing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>{isAr ? "بدء المزامنة الآن" : "Sync Prices Now"}</span>
          </button>
        </div>
      </div>
    </AdminModal>
  );
}
