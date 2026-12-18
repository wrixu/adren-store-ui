"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  CheckCircle2,
  FolderPlus,
  ImagePlus,
  KeyRound,
  Loader2,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  Zap,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  BulkEpinCatalogPickerModal,
  type PickedBulkEpinOffer,
} from "@/components/admin/BulkEpinCatalogPickerModal";
import { SupplierHealthBanner } from "@/components/admin/SupplierHealthBanner";
import {
  adminBulkAddCodesAction,
  adminRevokeDigitalCodeAction,
  adminUploadProductImageAction,
  adminUpsertCategoryAction,
  adminUpsertPackageAction,
  adminUpsertProductAction,
} from "@/lib/actions/admin";
import type {
  AdminDigitalCodeRow,
  AdminPackageItem,
  AdminProductItem,
  BulkEpinHealthInfo,
} from "@/lib/data/admin";
import type { SupplierMetaConfig } from "@/lib/suppliers/types";
import type {
  DeliveryType,
  FulfillmentMode,
  ProductCustomField,
  StoreCategory,
} from "@/types/store";

export function AdminCatalogTab({
  categories,
  products,
  supplierHealth,
  webhookSecretConfigured = false,
}: {
  categories: StoreCategory[];
  products: AdminProductItem[];
  supplierHealth?: BulkEpinHealthInfo;
  webhookSecretConfigured?: boolean;
}) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  // Category Form State
  const [catSlug, setCatSlug] = useState("");
  const [catAr, setCatAr] = useState("");
  const [catEn, setCatEn] = useState("");
  const [catSort, setCatSort] = useState("10");
  const [savingCat, setSavingCat] = useState(false);

  // Product Form State
  const [editingProdId, setEditingProdId] = useState<string>("");
  const [prodSlug, setProdSlug] = useState("");
  const [prodCatId, setProdCatId] = useState(categories[0]?.id || "");
  const [prodAr, setProdAr] = useState("");
  const [prodEn, setProdEn] = useState("");
  const [prodBrand, setProdBrand] = useState("");
  const [prodSubAr, setProdSubAr] = useState("");
  const [prodSubEn, setProdSubEn] = useState("");
  const [prodDelivery, setProdDelivery] = useState<DeliveryType>("id_topup");
  const [prodSpeedAr, setProdSpeedAr] = useState("فوري");
  const [prodSpeedEn, setProdSpeedEn] = useState("Instant");
  const [prodImageUrl, setProdImageUrl] = useState("");
  const [prodAccent, setProdAccent] = useState("#10B981");
  const [prodFieldsJson, setProdFieldsJson] = useState(
    '[{"key":"player_id","label_ar":"معرّف اللاعب (Player ID)","label_en":"Player ID","placeholder":"5148920341","required":true,"type":"text"}]'
  );
  const [prodFeatured, setProdFeatured] = useState(false);
  const [prodBestSeller, setProdBestSeller] = useState(false);
  const [prodActive, setProdActive] = useState(true);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingProd, setSavingProd] = useState(false);

  // Package Form State
  const [pkgProductId, setPkgProductId] = useState(products[0]?.id || "");
  const [editingPkgId, setEditingPkgId] = useState("");
  const [pkgSlug, setPkgSlug] = useState("");
  const [pkgAr, setPkgAr] = useState("");
  const [pkgEn, setPkgEn] = useState("");
  const [pkgCost, setPkgCost] = useState("8.50");
  const [pkgPrice, setPkgPrice] = useState("9.95");
  const [pkgSilver, setPkgSilver] = useState("");
  const [pkgNoir, setPkgNoir] = useState("");
  const [pkgStock, setPkgStock] = useState("50");
  const [pkgLowThreshold, setPkgLowThreshold] = useState("5");
  const [pkgPopular, setPkgPopular] = useState(false);
  const [pkgActive, setPkgActive] = useState(true);
  const [pkgFulfillmentMode, setPkgFulfillmentMode] =
    useState<FulfillmentMode>("manual");
  const [pkgSupplierProvider, setPkgSupplierProvider] = useState("bulkepin");
  const [pkgSupplierProductId, setPkgSupplierProductId] = useState("");
  const [pkgMaxCostUsd, setPkgMaxCostUsd] = useState("");
  const [pkgAutoFallback, setPkgAutoFallback] = useState(true);
  const [pkgSupplierMetaJson, setPkgSupplierMetaJson] = useState(
    '{\n  "kind": "topups"\n}'
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [savingPkg, setSavingPkg] = useState(false);

  const loadProductIntoForm = (p: AdminProductItem) => {
    setEditingProdId(p.id);
    setProdSlug(p.slug);
    setProdCatId(p.category_id);
    setProdAr(p.name_ar);
    setProdEn(p.name_en);
    setProdBrand(p.brand_tag);
    setProdSubAr(p.subtitle_ar);
    setProdSubEn(p.subtitle_en);
    setProdDelivery(p.delivery_type);
    setProdSpeedAr(p.delivery_speed_ar);
    setProdSpeedEn(p.delivery_speed_en);
    setProdImageUrl(p.image_url);
    setProdAccent(p.accent_hex);
    setProdFieldsJson(JSON.stringify(p.custom_fields || [], null, 2));
    setProdFeatured(p.is_featured);
    setProdBestSeller(p.is_best_seller);
    setProdActive(p.is_active);
  };

  const resetProductForm = () => {
    setEditingProdId("");
    setProdSlug("");
    setProdAr("");
    setProdEn("");
    setProdBrand("");
    setProdSubAr("");
    setProdSubEn("");
    setProdImageUrl("");
    setProdFeatured(false);
    setProdBestSeller(false);
    setProdActive(true);
  };

  const loadPackageIntoForm = (pkg: AdminPackageItem) => {
    setPkgProductId(pkg.product_id);
    setEditingPkgId(pkg.id);
    setPkgSlug(pkg.slug);
    setPkgAr(pkg.label_ar);
    setPkgEn(pkg.label_en);
    setPkgCost(String(pkg.cost_usd));
    setPkgPrice(String(pkg.price_usd));
    setPkgSilver(pkg.silver_price_usd ? String(pkg.silver_price_usd) : "");
    setPkgNoir(pkg.noir_price_usd ? String(pkg.noir_price_usd) : "");
    setPkgStock(String(pkg.manual_stock));
    setPkgLowThreshold(String(pkg.low_stock_threshold));
    setPkgPopular(pkg.is_popular);
    setPkgActive(pkg.is_active);
    setPkgFulfillmentMode(pkg.fulfillment_mode || "manual");
    setPkgSupplierProvider(pkg.supplier_provider || "bulkepin");
    setPkgSupplierProductId(pkg.supplier_product_id || "");
    setPkgMaxCostUsd(
      pkg.max_supplier_cost_usd !== null && pkg.max_supplier_cost_usd !== undefined
        ? String(pkg.max_supplier_cost_usd)
        : ""
    );
    setPkgAutoFallback(pkg.auto_fallback_to_manual !== false);
    setPkgSupplierMetaJson(
      JSON.stringify(pkg.supplier_meta || { kind: "topups" }, null, 2)
    );
  };

  const handlePickedOffer = (picked: PickedBulkEpinOffer) => {
    setPkgFulfillmentMode("supplier_api");
    setPkgSupplierProvider("bulkepin");
    setPkgSupplierProductId(picked.supplierProductId);
    setPkgSupplierMetaJson(JSON.stringify(picked.supplierMeta, null, 2));
    if (picked.costUsd > 0) {
      setPkgCost(picked.costUsd.toFixed(4));
      if (!pkgMaxCostUsd) {
        setPkgMaxCostUsd((picked.costUsd * 1.05).toFixed(4));
      }
    }
    if (!pkgEn.trim()) setPkgEn(picked.offerName);
    if (!pkgAr.trim()) setPkgAr(picked.offerName);
    if (!pkgSlug.trim()) {
      setPkgSlug(
        picked.offerName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "")
          .slice(0, 48)
      );
    }
    showToast(
      isAr
        ? `تم ربط عرض Bulk Epin: ${picked.offerName}`
        : `Mapped Bulk Epin offer: ${picked.offerName}`
    );
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCat(true);
    try {
      const res = await adminUpsertCategoryAction(
        {
          slug: catSlug,
          nameAr: catAr,
          nameEn: catEn,
          sortOrder: Number(catSort || 0),
          isActive: true,
        },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setCatSlug("");
      setCatAr("");
      setCatEn("");
      router.refresh();
      showToast(isAr ? "تم حفظ التصنيف" : "Category saved");
    } finally {
      setSavingCat(false);
    }
  };

  const handleImageUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await adminUploadProductImageAction(fd, lang);
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setProdImageUrl(res.publicUrl);
      showToast(isAr ? "تم رفع صورة المنتج" : "Product image uploaded");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    let parsedFields: ProductCustomField[] = [];
    try {
      parsedFields = JSON.parse(prodFieldsJson || "[]");
      if (!Array.isArray(parsedFields)) throw new Error("Must be array");
    } catch {
      showToast(
        isAr ? "صيغة الحقول المخصصة JSON غير صالحة." : "Invalid custom fields JSON.",
        "error"
      );
      return;
    }

    setSavingProd(true);
    try {
      const res = await adminUpsertProductAction(
        {
          id: editingProdId || undefined,
          slug: prodSlug,
          categoryId: prodCatId,
          nameAr: prodAr,
          nameEn: prodEn,
          brandTag: prodBrand,
          subtitleAr: prodSubAr,
          subtitleEn: prodSubEn,
          deliveryType: prodDelivery,
          deliverySpeedAr: prodSpeedAr,
          deliverySpeedEn: prodSpeedEn,
          imageUrl: prodImageUrl,
          accentHex: prodAccent,
          surfaceTint: "#121821",
          customFields: parsedFields,
          isFeatured: prodFeatured,
          isBestSeller: prodBestSeller,
          isActive: prodActive,
          sortOrder: products.length + 1,
        },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      resetProductForm();
      router.refresh();
      showToast(isAr ? "تم حفظ المنتج بنجاح" : "Product saved");
    } finally {
      setSavingProd(false);
    }
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    let parsedSupplierMeta: SupplierMetaConfig = {};
    if (pkgFulfillmentMode === "supplier_api") {
      try {
        parsedSupplierMeta = JSON.parse(pkgSupplierMetaJson || "{}") as SupplierMetaConfig;
      } catch {
        showToast(
          isAr
            ? "صيغة JSON في إعدادات المورد غير صحيحة"
            : "Invalid supplier_meta JSON",
          "error"
        );
        return;
      }
    }

    setSavingPkg(true);
    try {
      const res = await adminUpsertPackageAction(
        {
          id: editingPkgId || undefined,
          productId: pkgProductId,
          slug: pkgSlug,
          labelAr: pkgAr,
          labelEn: pkgEn,
          priceUsd: Number(pkgPrice),
          silverPriceUsd: pkgSilver ? Number(pkgSilver) : null,
          noirPriceUsd: pkgNoir ? Number(pkgNoir) : null,
          costUsd: Number(pkgCost || 0),
          manualStock: Number(pkgStock || 0),
          lowStockThreshold: Number(pkgLowThreshold || 5),
          isPopular: pkgPopular,
          isActive: pkgActive,
          sortOrder: 1,
          fulfillmentMode: pkgFulfillmentMode,
          supplierProvider:
            pkgFulfillmentMode === "supplier_api" ? pkgSupplierProvider : null,
          supplierProductId:
            pkgFulfillmentMode === "supplier_api" ? pkgSupplierProductId : null,
          supplierMeta:
            pkgFulfillmentMode === "supplier_api" ? parsedSupplierMeta : undefined,
          maxSupplierCostUsd:
            pkgFulfillmentMode === "supplier_api" && pkgMaxCostUsd
              ? Number(pkgMaxCostUsd)
              : null,
          autoFallbackToManual: pkgAutoFallback,
        },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setEditingPkgId("");
      setPkgSlug("");
      setPkgAr("");
      setPkgEn("");
      setPkgSupplierProductId("");
      setPkgMaxCostUsd("");
      router.refresh();
      showToast(isAr ? "تم حفظ الباقة والأسعار" : "Package saved");
    } finally {
      setSavingPkg(false);
    }
  };

  return (
    <div className="space-y-6">
      {supplierHealth && (
        <SupplierHealthBanner
          initialHealth={supplierHealth}
          webhookSecretConfigured={webhookSecretConfigured}
          lang={lang}
        />
      )}

      {/* Categories Quick Row + Creator */}
      <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FolderPlus className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-bold">
            {isAr ? "التصنيفات" : "Categories"} ({categories.length})
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={async () => {
                await adminUpsertCategoryAction(
                  {
                    id: c.id,
                    slug: c.slug,
                    nameAr: c.name_ar,
                    nameEn: c.name_en,
                    sortOrder: c.sort_order,
                    isActive: !c.is_active,
                  },
                  lang
                );
                router.refresh();
              }}
              className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                c.is_active
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-500 line-through"
              }`}
            >
              {isAr ? c.name_ar : c.name_en} ({c.slug})
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSaveCategory}
          className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2 border-t border-white/[0.07]"
        >
          <input
            type="text"
            required
            dir="ltr"
            value={catSlug}
            onChange={(e) => setCatSlug(e.target.value)}
            placeholder="slug (e.g. subscriptions)"
            className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            required
            value={catAr}
            onChange={(e) => setCatAr(e.target.value)}
            placeholder={isAr ? "الاسم بالعربية" : "Arabic Name"}
            className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            required
            dir="ltr"
            value={catEn}
            onChange={(e) => setCatEn(e.target.value)}
            placeholder="English Name"
            className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
          />
          <div className="flex gap-2">
            <input
              type="number"
              value={catSort}
              onChange={(e) => setCatSort(e.target.value)}
              className="w-16 rounded-xl border border-white/10 bg-[#050507] px-2 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={savingCat}
              className="flex-1 rounded-xl bg-white hover:bg-emerald-400 text-[#050507] text-xs font-bold py-2 px-3 transition-colors"
            >
              {savingCat ? "..." : isAr ? "إضافة تصنيف" : "Add Category"}
            </button>
          </div>
        </form>
      </div>

      {/* Product Editor + Existing Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSaveProduct}
          className="lg:col-span-5 rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-3 self-start"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <PackagePlus className="w-4 h-4 text-emerald-400" />
              <span>
                {editingProdId
                  ? isAr
                    ? "تعديل المنتج"
                    : "Edit Product"
                  : isAr
                  ? "إضافة منتج جديد"
                  : "Create Product"}
              </span>
            </h3>
            {editingProdId && (
              <button
                type="button"
                onClick={resetProductForm}
                className="text-[11px] text-zinc-400 hover:text-white underline"
              >
                {isAr ? "منتج جديد" : "Reset"}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              dir="ltr"
              value={prodSlug}
              onChange={(e) => setProdSlug(e.target.value)}
              placeholder="slug (pubg-uc)"
              className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
            />
            <select
              value={prodCatId}
              onChange={(e) => setProdCatId(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {isAr ? c.name_ar : c.name_en}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={prodAr}
              onChange={(e) => setProdAr(e.target.value)}
              placeholder={isAr ? "الاسم عربي" : "Arabic Name"}
              className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              required
              dir="ltr"
              value={prodEn}
              onChange={(e) => setProdEn(e.target.value)}
              placeholder="English Name"
              className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              dir="ltr"
              value={prodBrand}
              onChange={(e) => setProdBrand(e.target.value)}
              placeholder="BRAND TAG"
              className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
            />
            <select
              value={prodDelivery}
              onChange={(e) => setProdDelivery(e.target.value as DeliveryType)}
              className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
            >
              <option value="id_topup">id_topup (Manual/Direct)</option>
              <option value="digital_code">digital_code (Auto Vault)</option>
              <option value="external_api">external_api (Supplier API)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={prodSubAr}
              onChange={(e) => setProdSubAr(e.target.value)}
              placeholder={isAr ? "وصف مختصر عربي" : "Subtitle AR"}
              className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              dir="ltr"
              value={prodSubEn}
              onChange={(e) => setProdSubEn(e.target.value)}
              placeholder="Subtitle EN"
              className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              dir="ltr"
              value={prodImageUrl}
              onChange={(e) => setProdImageUrl(e.target.value)}
              placeholder="Image URL or upload"
              className="flex-1 rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
            />
            <label className="rounded-xl border border-white/12 bg-white/[0.05] hover:bg-white/10 px-3 py-2 text-xs cursor-pointer inline-flex items-center gap-1 shrink-0">
              {uploadingImg ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ImagePlus className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>{isAr ? "رفع" : "Upload"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="sr-only"
                onChange={(e) => handleImageUpload(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-zinc-400 block">
              {isAr ? "الحقول المخصصة (JSON)" : "Custom Input Fields (JSON)"}
            </label>
            <textarea
              rows={3}
              dir="ltr"
              value={prodFieldsJson}
              onChange={(e) => setProdFieldsJson(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#050507] p-2.5 text-[11px] font-mono text-zinc-200"
            />
          </div>

          <div className="flex flex-wrap gap-3 text-xs text-zinc-300">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={prodActive}
                onChange={(e) => setProdActive(e.target.checked)}
              />
              <span>{isAr ? "مفعّل" : "Active"}</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={prodFeatured}
                onChange={(e) => setProdFeatured(e.target.checked)}
              />
              <span>{isAr ? "مميز (Hero)" : "Featured"}</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={prodBestSeller}
                onChange={(e) => setProdBestSeller(e.target.checked)}
              />
              <span>{isAr ? "الأكثر مبيعاً" : "Best Seller"}</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={savingProd}
            className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            {savingProd && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isAr ? "حفظ المنتج" : "Save Product"}</span>
          </button>
        </form>

        {/* Product List & Package Pricing */}
        <div className="lg:col-span-7 space-y-4">
          {/* Package Editor */}
          <form
            onSubmit={handleSavePackage}
            className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400" />
                <span>
                  {editingPkgId
                    ? isAr
                      ? "تعديل باقة وسعر"
                      : "Edit Package"
                    : isAr
                    ? "إضافة باقة لمنتج"
                    : "Add Package Tier"}
                </span>
              </h3>
              {editingPkgId && (
                <button
                  type="button"
                  onClick={() => setEditingPkgId("")}
                  className="text-[11px] text-zinc-400 underline"
                >
                  {isAr ? "باقة جديدة" : "New Package"}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={pkgProductId}
                onChange={(e) => setPkgProductId(e.target.value)}
                className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {isAr ? p.name_ar : p.name_en}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                dir="ltr"
                value={pkgSlug}
                onChange={(e) => setPkgSlug(e.target.value)}
                placeholder="package-slug"
                className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={pkgAr}
                onChange={(e) => setPkgAr(e.target.value)}
                placeholder={isAr ? "اسم الباقة عربي" : "Label AR"}
                className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                required
                dir="ltr"
                value={pkgEn}
                onChange={(e) => setPkgEn(e.target.value)}
                placeholder="Label EN"
                className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="text-[10px] text-zinc-400 block mb-1">
                  {isAr ? "التكلفة ($)" : "Cost USD"}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  dir="ltr"
                  value={pkgCost}
                  onChange={(e) => setPkgCost(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#050507] px-2.5 py-2 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-zinc-400 block mb-1">
                  {isAr ? "سعر البيع ($)" : "Retail USD"}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  dir="ltr"
                  value={pkgPrice}
                  onChange={(e) => setPkgPrice(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#050507] px-2.5 py-2 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-zinc-400 block mb-1">
                  Silver ($)
                </label>
                <input
                  type="number"
                  step="0.0001"
                  dir="ltr"
                  value={pkgSilver}
                  onChange={(e) => setPkgSilver(e.target.value)}
                  placeholder="auto"
                  className="w-full rounded-xl border border-white/10 bg-[#050507] px-2.5 py-2 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-zinc-400 block mb-1">
                  Emerald Noir ($)
                </label>
                <input
                  type="number"
                  step="0.0001"
                  dir="ltr"
                  value={pkgNoir}
                  onChange={(e) => setPkgNoir(e.target.value)}
                  placeholder="auto"
                  className="w-full rounded-xl border border-white/10 bg-[#050507] px-2.5 py-2 text-xs font-mono text-white"
                />
              </div>
            </div>

            {/* Fulfillment Mode & Supplier Routing */}
            <div className="rounded-xl border border-white/10 bg-[#050507] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-white flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {isAr ? "آلية التنفيذ والتسليم" : "Fulfillment Routing"}
                  </span>
                </label>
                <select
                  value={pkgFulfillmentMode}
                  onChange={(e) =>
                    setPkgFulfillmentMode(e.target.value as FulfillmentMode)
                  }
                  className="rounded-lg border border-white/12 bg-[#0B0B0F] px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="vault">
                    {isAr ? "خزنة الأكواد الفورية (Vault)" : "Code Vault (vault)"}
                  </option>
                  <option value="supplier_api">
                    {isAr
                      ? "مورد API تلقائي (Bulk Epin)"
                      : "Supplier API (Bulk Epin)"}
                  </option>
                  <option value="manual">
                    {isAr ? "تنفيذ يدوي (Manual)" : "Manual Ops (manual)"}
                  </option>
                </select>
              </div>

              {pkgFulfillmentMode === "supplier_api" && (
                <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-emerald-300">
                      {isAr
                        ? "توجيه تلقائي 24/7 مع فحص السعر وحماية الأرباح قبل الشراء"
                        : "24/7 automated routing with live quote Margin Guard"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPickerOpen(true)}
                      className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-1.5 text-[11px] font-bold text-emerald-200 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Search className="w-3 h-3" />
                      <span>
                        {isAr
                          ? "تصفح كتالوج Bulk Epin الحي"
                          : "Browse Bulk Epin Catalog"}
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">
                        {isAr ? "مزود الخدمة" : "Provider"}
                      </label>
                      <select
                        value={pkgSupplierProvider}
                        onChange={(e) => setPkgSupplierProvider(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-2.5 py-2 text-xs text-white"
                      >
                        <option value="bulkepin">Bulk Epin (bulkepin)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">
                        {isAr ? "معرف العرض عند المورد" : "Supplier Offer ID"}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={pkgSupplierProductId}
                        onChange={(e) => setPkgSupplierProductId(e.target.value)}
                        placeholder="offer_id / card_id / key_id"
                        className="w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-2.5 py-2 text-xs font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">
                        {isAr
                          ? "سقف تكلفة المورد ($)"
                          : "Max Cost Guard ($)"}
                      </label>
                      <input
                        type="number"
                        step="0.0001"
                        dir="ltr"
                        value={pkgMaxCostUsd}
                        onChange={(e) => setPkgMaxCostUsd(e.target.value)}
                        placeholder={isAr ? "تلقائي 98%" : "Auto 98%"}
                        className="w-full rounded-xl border border-white/10 bg-[#0B0B0F] px-2.5 py-2 text-xs font-mono text-white"
                      />
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pkgAutoFallback}
                      onChange={(e) => setPkgAutoFallback(e.target.checked)}
                    />
                    <span>
                      {isAr
                        ? "تحويل للتنفيذ اليدوي عند فشل المورد أو حماية الأرباح (بدلاً من الاسترداد الفوري)"
                        : "Fallback to manual queue on supplier fail / margin guard (instead of auto-refund)"}
                    </span>
                  </label>

                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-400 block">
                      {isAr
                        ? "بيانات المورد (supplier_meta JSON — تُعبأ تلقائياً من الكتالوج)"
                        : "Supplier Metadata (JSON — auto-filled from catalog picker)"}
                    </label>
                    <textarea
                      rows={3}
                      dir="ltr"
                      value={pkgSupplierMetaJson}
                      onChange={(e) => setPkgSupplierMetaJson(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0B0F] p-2 text-[11px] font-mono text-zinc-200"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 items-end">
              <div>
                <label className="text-[10px] text-zinc-400 block mb-1">
                  {isAr ? "مخزون يدوي (ID)" : "Manual Stock"}
                </label>
                <input
                  type="number"
                  dir="ltr"
                  value={pkgStock}
                  onChange={(e) => setPkgStock(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#050507] px-2.5 py-2 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-zinc-400 block mb-1">
                  {isAr ? "تنبيه انخفاض المخزون" : "Low Stock Alert"}
                </label>
                <input
                  type="number"
                  dir="ltr"
                  value={pkgLowThreshold}
                  onChange={(e) => setPkgLowThreshold(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#050507] px-2.5 py-2 text-xs font-mono text-white"
                />
              </div>
              <button
                type="submit"
                disabled={savingPkg}
                className="rounded-xl bg-white hover:bg-emerald-400 text-[#050507] py-2 px-3 text-xs font-bold transition-colors disabled:opacity-50"
              >
                {savingPkg ? "..." : isAr ? "حفظ الباقة" : "Save Package"}
              </button>
            </div>
          </form>

          {/* Products & Packages Accordion List */}
          <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-4 space-y-3 max-h-[540px] overflow-y-auto">
            {products.map((prod) => (
              <div
                key={prod.id}
                className="rounded-xl border border-white/[0.08] bg-[#050507] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white truncate">
                        {isAr ? prod.name_ar : prod.name_en}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-400">
                        ({prod.delivery_type})
                      </span>
                      {!prod.is_active && (
                        <span className="text-[10px] text-rose-400">
                          {isAr ? "معطّل" : "Inactive"}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadProductIntoForm(prod)}
                    className="rounded-lg border border-white/12 px-2.5 py-1 text-[11px] text-zinc-200 hover:border-emerald-500/50"
                  >
                    {isAr ? "تعديل" : "Edit"}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {prod.packages.map((pkg) => {
                    const isApiMode = pkg.fulfillment_mode === "supplier_api";
                    const isVaultMode =
                      pkg.fulfillment_mode === "vault" ||
                      (!isApiMode && prod.delivery_type === "digital_code");
                    const realStock = isVaultMode
                      ? pkg.available_codes_count
                      : pkg.manual_stock;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => loadPackageIntoForm(pkg)}
                        className="rounded-lg border border-white/[0.07] bg-[#0B0B0F] hover:border-white/25 px-3 py-2 flex items-center justify-between gap-2 text-start text-[11px]"
                      >
                        <div className="min-w-0 flex items-center gap-1.5">
                          <span className="font-medium text-zinc-200 truncate">
                            {isAr ? pkg.label_ar : pkg.label_en}
                          </span>
                          {isApiMode && (
                            <span className="rounded px-1.5 py-0.5 text-[9px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 shrink-0">
                              API
                            </span>
                          )}
                        </div>
                        <span
                          dir="ltr"
                          className="font-mono text-zinc-400 shrink-0 tabular-nums"
                        >
                          ${pkg.price_usd.toFixed(2)} (C:${pkg.cost_usd.toFixed(2)}) ·{" "}
                          {isApiMode ? (
                            <strong className="text-emerald-400">24/7</strong>
                          ) : (
                            <strong
                              className={
                                realStock <= pkg.low_stock_threshold
                                  ? "text-rose-400"
                                  : "text-emerald-400"
                              }
                            >
                              {realStock}
                            </strong>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <BulkEpinCatalogPickerModal
        open={pickerOpen}
        lang={lang}
        onClose={() => setPickerOpen(false)}
        onSelectOffer={handlePickedOffer}
      />
    </div>
  );
}

export function AdminVaultTab({
  products,
  digitalCodes,
}: {
  products: AdminProductItem[];
  digitalCodes: AdminDigitalCodeRow[];
}) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const codeProducts = products.filter(
    (p) =>
      p.delivery_type === "digital_code" ||
      p.packages.some((pkg) => pkg.fulfillment_mode === "vault")
  );
  const packageOptions = codeProducts.flatMap((p) =>
    p.packages.map((pkg) => ({
      pkg,
      label: `${isAr ? p.name_ar : p.name_en} — ${
        isAr ? pkg.label_ar : pkg.label_en
      }`,
    }))
  );

  const [selectedPkgId, setSelectedPkgId] = useState(
    packageOptions[0]?.pkg.id || ""
  );
  const [rawBulkText, setRawBulkText] = useState("");
  const [adding, setAdding] = useState(false);

  const filteredCodes = digitalCodes.filter(
    (c) => !selectedPkgId || c.package_id === selectedPkgId
  );

  const handleBulkAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkgId) return;
    setAdding(true);
    try {
      const res = await adminBulkAddCodesAction(selectedPkgId, rawBulkText, lang);
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setRawBulkText("");
      router.refresh();
      showToast(
        isAr
          ? `تمت إضافة ${res.added} كود وتخطي ${res.skipped} مكرر`
          : `Added ${res.added} key(s), skipped ${res.skipped} duplicate(s)`
      );
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <form
        onSubmit={handleBulkAdd}
        className="lg:col-span-5 rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-4 self-start"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-bold">
            {isAr ? "تعبئة خزنة الأكواد الرقمية" : "Bulk Add Digital Keys"}
          </h2>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-zinc-400 block">
            {isAr ? "اختر باقة الكود" : "Select Package"}
          </label>
          <select
            value={selectedPkgId}
            onChange={(e) => setSelectedPkgId(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#050507] px-3 py-2.5 text-xs text-white"
          >
            {packageOptions.map((opt) => (
              <option key={opt.pkg.id} value={opt.pkg.id}>
                {opt.label} ({opt.pkg.available_codes_count})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-zinc-400 block">
            {isAr
              ? "الصق الأكواد (كود واحد في كل سطر)"
              : "Paste serial codes (one per line)"}
          </label>
          <textarea
            rows={8}
            required
            dir="ltr"
            value={rawBulkText}
            onChange={(e) => setRawBulkText(e.target.value)}
            placeholder={"PSN-XXXX-YYYY-ZZZZ\nPSN-AAAA-BBBB-CCCC"}
            className="w-full rounded-xl border border-white/10 bg-[#050507] p-3 text-xs font-mono text-emerald-300 outline-none focus:border-emerald-500"
          />
        </div>

        <button
          type="submit"
          disabled={adding || !selectedPkgId}
          className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] py-3 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          {adding ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          <span>{isAr ? "حفظ الأكواد في الخزنة" : "Store Keys in Vault"}</span>
        </button>
      </form>

      <div className="lg:col-span-7 rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Box className="w-4 h-4 text-emerald-400" />
            <span>{isAr ? "مخزون الباقة المختارة" : "Package Code Inventory"}</span>
          </h3>
          <span className="text-xs text-zinc-400 tabular-nums">
            {filteredCodes.length}
          </span>
        </div>

        <div className="space-y-2 max-h-[460px] overflow-y-auto">
          {filteredCodes.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">
              {isAr ? "لا توجد أكواد مسجلة لهذه الباقة بعد." : "No codes in vault for this package."}
            </p>
          ) : (
            filteredCodes.map((row) => (
              <div
                key={row.id}
                className="rounded-xl border border-white/[0.08] bg-[#050507] px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <code dir="ltr" className="font-mono text-xs text-zinc-200 block truncate">
                    {row.status === "available"
                      ? row.code
                      : `${row.code.slice(0, 4)}••••••••${row.code.slice(-3)}`}
                  </code>
                  <span className="text-[10px] text-zinc-500">
                    {row.status.toUpperCase()} ·{" "}
                    {new Date(row.created_at).toLocaleDateString("en-US")}
                  </span>
                </div>

                {row.status === "available" && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await adminRevokeDigitalCodeAction(row.id, lang);
                      if (!res.ok) showToast(res.error, "error");
                      else {
                        router.refresh();
                        showToast(isAr ? "تم إبطال الكود" : "Code revoked");
                      }
                    }}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10"
                    title="Revoke unused code"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
