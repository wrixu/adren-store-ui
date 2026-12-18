"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FolderCog,
  KeyRound,
  Loader2,
  PackagePlus,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_CARD_CLS,
  ADMIN_INPUT_CLS,
  ADMIN_SUBCARD_CLS,
  AdminDrawer,
} from "@/components/admin/AdminUi";
import {
  CategoriesManagerModal,
  PackageDrawer,
  ProductDrawer,
} from "@/components/admin/AdminCatalogDrawers";
import {
  BulkEpinImporterModal,
  SyncPricesConfirmModal,
} from "@/components/admin/BulkEpinImporterModal";
import { SupplierHealthPill } from "@/components/admin/SupplierHealthBanner";
import {
  adminBulkAddCodesAction,
  adminRevokeDigitalCodeAction,
  adminUpsertProductAction,
} from "@/lib/actions/admin";
import type {
  AdminDigitalCodeRow,
  AdminPackageItem,
  AdminProductItem,
  BulkEpinHealthInfo,
} from "@/lib/data/admin";
import type { StoreCategory } from "@/types/store";

export function AdminCatalogTab({
  categories,
  products,
  supplierHealth,
}: {
  categories: StoreCategory[];
  products: AdminProductItem[];
  supplierHealth?: BulkEpinHealthInfo;
}) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [expandedProductIds, setExpandedProductIds] = useState<
    Record<string, boolean>
  >(() =>
    products[0] ? { [products[0].id]: true } : {}
  );
  const [togglingProdId, setTogglingProdId] = useState<string | null>(null);

  // Modals / Slide-over Drawers state
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);
  const [productDrawerOpen, setProductDrawerOpen] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<AdminProductItem | null>(null);
  const [packageDrawerOpen, setPackageDrawerOpen] = useState(false);
  const [editingPackage, setEditingPackage] =
    useState<AdminPackageItem | null>(null);
  const [defaultPackageProductId, setDefaultPackageProductId] = useState(
    products[0]?.id || ""
  );
  const [importerOpen, setImporterOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const categoryNameById = useMemo(
    () =>
      new Map(
        categories.map((c) => [c.id, isAr ? c.name_ar : c.name_en])
      ),
    [categories, isAr]
  );

  const productCountByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);
    }
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.category_id !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.name_ar.toLowerCase().includes(q) ||
        p.name_en.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    });
  }, [products, categoryFilter, search]);

  const toggleExpand = (productId: string) => {
    setExpandedProductIds((prev) => ({
      ...prev,
      [productId]: !prev[productId],
    }));
  };

  const handleToggleProductActive = async (prod: AdminProductItem) => {
    setTogglingProdId(prod.id);
    try {
      const res = await adminUpsertProductAction(
        {
          id: prod.id,
          slug: prod.slug,
          categoryId: prod.category_id,
          nameAr: prod.name_ar,
          nameEn: prod.name_en,
          brandTag: prod.brand_tag || "ADREN",
          subtitleAr: prod.subtitle_ar,
          subtitleEn: prod.subtitle_en,
          deliveryType: prod.delivery_type,
          deliverySpeedAr: prod.delivery_speed_ar || "فوري",
          deliverySpeedEn: prod.delivery_speed_en || "Instant",
          imageUrl: prod.image_url,
          accentHex: prod.accent_hex || "#10B981",
          surfaceTint: prod.surface_tint || "#121821",
          customFields: prod.custom_fields || [],
          isFeatured: prod.is_featured,
          isBestSeller: prod.is_best_seller,
          isActive: !prod.is_active,
          sortOrder: prod.sort_order,
        },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      router.refresh();
      showToast(
        !prod.is_active
          ? isAr
            ? "تم تفعيل المنتج"
            : "Product activated"
          : isAr
            ? "تم إخفاء المنتج"
            : "Product paused"
      );
    } finally {
      setTogglingProdId(null);
    }
  };

  const openAddProduct = () => {
    setEditingProduct(null);
    setProductDrawerOpen(true);
  };

  const openEditProduct = (prod: AdminProductItem) => {
    setEditingProduct(prod);
    setProductDrawerOpen(true);
  };

  const openAddPackage = (productId: string) => {
    setEditingPackage(null);
    setDefaultPackageProductId(productId);
    setPackageDrawerOpen(true);
  };

  const openEditPackage = (pkg: AdminPackageItem) => {
    setEditingPackage(pkg);
    setDefaultPackageProductId(pkg.product_id);
    setPackageDrawerOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Compact Toolbar: Search + Supplier Status Pill + Categories + New Product */}
      <div className={`${ADMIN_CARD_CLS} p-4 space-y-3.5`}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isAr
                  ? "بحث باسم المنتج أو slug..."
                  : "Search product by Arabic/English name or slug..."
              }
              className={`${ADMIN_INPUT_CLS} ps-10`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {supplierHealth && (
              <SupplierHealthPill initialHealth={supplierHealth} lang={lang} />
            )}
            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              className={ADMIN_BTN_SECONDARY_CLS}
            >
              <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isAr ? "مزامنة أسعار Bulk Epin" : "Sync Prices"}</span>
            </button>
            <button
              type="button"
              onClick={() => setCategoriesModalOpen(true)}
              className={ADMIN_BTN_SECONDARY_CLS}
            >
              <FolderCog className="w-4 h-4 text-emerald-400" />
              <span>{isAr ? "إدارة التصنيفات" : "Categories"}</span>
            </button>
            <button
              type="button"
              onClick={() => setImporterOpen(true)}
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-bold text-[13px] px-3.5 py-2 inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Zap className="w-4 h-4" />
              <span>{isAr ? "استيراد من Bulk Epin" : "Import Bulk Epin"}</span>
            </button>
            <button
              type="button"
              onClick={openAddProduct}
              className={ADMIN_BTN_PRIMARY_CLS}
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? "منتج جديد" : "New Product"}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
              categoryFilter === "all"
                ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300 font-semibold"
                : "border-[#243044] bg-[#182234] text-[#94A3B8] hover:text-[#E5EDF7]"
            }`}
          >
            {isAr ? "الكل" : "All"} ({products.length})
          </button>
          {categories.map((cat) => {
            const count = productCountByCategory.get(cat.id) ?? 0;
            const active = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                  active
                    ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300 font-semibold"
                    : "border-[#243044] bg-[#182234] text-[#94A3B8] hover:text-[#E5EDF7]"
                }`}
              >
                {isAr ? cat.name_ar : cat.name_en} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Product List / Accordion */}
      <div className="space-y-3">
        {filteredProducts.length === 0 ? (
          <div className={`${ADMIN_CARD_CLS} p-10 text-center space-y-3`}>
            <p className="text-[14px] text-[#94A3B8]">
              {isAr
                ? "لا توجد منتجات مطابقة لبحثك."
                : "No products match your filter."}
            </p>
            <button
              type="button"
              onClick={openAddProduct}
              className={ADMIN_BTN_PRIMARY_CLS}
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? "إضافة منتج جديد" : "Add Product"}</span>
            </button>
          </div>
        ) : (
          filteredProducts.map((prod) => {
            const isExpanded = Boolean(expandedProductIds[prod.id]);
            const hasApi = prod.packages.some(
              (p) => p.fulfillment_mode === "supplier_api"
            );
            const hasVault = prod.packages.some(
              (p) =>
                p.fulfillment_mode === "vault" ||
                (p.fulfillment_mode !== "supplier_api" &&
                  prod.delivery_type === "digital_code")
            );
            const hasManual = prod.packages.some(
              (p) =>
                p.fulfillment_mode === "manual" &&
                prod.delivery_type !== "digital_code"
            );

            return (
              <div
                key={prod.id}
                className={`${ADMIN_CARD_CLS} overflow-hidden transition-colors`}
              >
                {/* Main Product Row */}
                <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl border border-[#243044] bg-[#182234] flex items-center justify-center shrink-0 overflow-hidden">
                      {prod.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={prod.image_url}
                          alt={prod.name_en}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Sparkles className="w-4 h-4 text-emerald-400" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-[14px] font-bold text-[#E5EDF7] truncate">
                          {isAr ? prod.name_ar : prod.name_en}
                        </h3>
                        <span className="rounded-full border border-[#243044] bg-[#182234] px-2.5 py-0.5 text-[11px] font-medium text-[#94A3B8]">
                          {categoryNameById.get(prod.category_id) || "—"}
                        </span>
                        {hasApi && (
                          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                            ⚡ Bulk Epin
                          </span>
                        )}
                        {hasVault && (
                          <span className="rounded-full border border-[#334155] bg-[#182234] px-2 py-0.5 text-[11px] font-medium text-[#E5EDF7]">
                            {isAr ? "🔑 خزنة" : "🔑 Vault"}
                          </span>
                        )}
                        {hasManual && (
                          <span className="rounded-full border border-[#243044] bg-[#182234] px-2 py-0.5 text-[11px] font-medium text-[#94A3B8]">
                            {isAr ? "✋ يدوي" : "✋ Manual"}
                          </span>
                        )}
                      </div>
                      <p dir="ltr" className="text-[12px] text-[#94A3B8] truncate">
                        {isAr ? prod.name_en : prod.name_ar} · {prod.slug}
                      </p>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={togglingProdId === prod.id}
                      onClick={() => void handleToggleProductActive(prod)}
                      className={`rounded-xl border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                        prod.is_active
                          ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/20"
                          : "border-[#334155] bg-[#182234] text-[#94A3B8] hover:text-[#E5EDF7]"
                      }`}
                    >
                      {togglingProdId === prod.id
                        ? "..."
                        : prod.is_active
                          ? isAr
                            ? "مفعّل"
                            : "Active"
                          : isAr
                            ? "معطّل"
                            : "Hidden"}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleExpand(prod.id)}
                      className={ADMIN_BTN_SECONDARY_CLS}
                    >
                      <span>
                        {isAr
                          ? `الباقات (${prod.packages.length})`
                          : `Packages (${prod.packages.length})`}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#94A3B8]" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openAddPackage(prod.id)}
                      className="rounded-xl border border-emerald-500/35 bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-300 px-3 py-2 text-[13px] font-semibold inline-flex items-center gap-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAr ? "باقة" : "Package"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditProduct(prod)}
                      className={ADMIN_BTN_SECONDARY_CLS}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{isAr ? "تعديل" : "Edit"}</span>
                    </button>
                  </div>
                </div>

                {/* Expanded Inline Packages Sub-Table */}
                {isExpanded && (
                  <div className="border-t border-[#243044] bg-[#0B0F17]/60 px-4 py-3">
                    {prod.packages.length === 0 ? (
                      <div className="py-4 text-center text-[13px] text-[#94A3B8] flex items-center justify-center gap-3">
                        <span>
                          {isAr
                            ? "لا توجد باقات مضافة لهذا المنتج بعد."
                            : "No packages yet for this product."}
                        </span>
                        <button
                          type="button"
                          onClick={() => openAddPackage(prod.id)}
                          className="text-emerald-400 hover:underline font-semibold"
                        >
                          {isAr ? "+ إضافة أول باقة" : "+ Add first package"}
                        </button>
                      </div>
                    ) : (
                      <>
                        {/* Desktop Table */}
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-[13px]">
                            <thead>
                              <tr className="text-[#94A3B8] border-b border-[#243044]">
                                <th className="py-2 px-3 text-start font-semibold">
                                  {isAr ? "الباقة" : "Package"}
                                </th>
                                <th className="py-2 px-3 text-start font-semibold">
                                  {isAr ? "التكلفة ($)" : "Cost ($)"}
                                </th>
                                <th className="py-2 px-3 text-start font-semibold">
                                  {isAr ? "سعر البيع ($)" : "Price ($)"}
                                </th>
                                <th className="py-2 px-3 text-start font-semibold">
                                  {isAr ? "صافي الربح" : "Net Profit"}
                                </th>
                                <th className="py-2 px-3 text-start font-semibold">
                                  {isAr ? "التنفيذ" : "Fulfillment"}
                                </th>
                                <th className="py-2 px-3 text-end font-semibold">
                                  {isAr ? "إجراء" : "Action"}
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#243044]/70">
                              {prod.packages.map((pkg) => {
                                const isApi =
                                  pkg.fulfillment_mode === "supplier_api";
                                const isVault =
                                  pkg.fulfillment_mode === "vault" ||
                                  (!isApi && prod.delivery_type === "digital_code");
                                const profit = pkg.price_usd - pkg.cost_usd;
                                const pct =
                                  pkg.cost_usd > 0
                                    ? (profit / pkg.cost_usd) * 100
                                    : 0;

                                return (
                                  <tr
                                    key={pkg.id}
                                    className="hover:bg-[#111827]/70 transition-colors"
                                  >
                                    <td className="py-2.5 px-3">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-[#E5EDF7]">
                                          {isAr ? pkg.label_ar : pkg.label_en}
                                        </span>
                                        {!pkg.is_active && (
                                          <span className="text-[11px] text-rose-400">
                                            ({isAr ? "معطّلة" : "Off"})
                                          </span>
                                        )}
                                      </div>
                                      <span
                                        dir="ltr"
                                        className="block text-[11px] text-[#64748B]"
                                      >
                                        {isAr ? pkg.label_en : pkg.label_ar}
                                      </span>
                                    </td>
                                    <td
                                      dir="ltr"
                                      className="py-2.5 px-3 font-mono text-[#94A3B8] tabular-nums"
                                    >
                                      ${pkg.cost_usd.toFixed(4)}
                                    </td>
                                    <td
                                      dir="ltr"
                                      className="py-2.5 px-3 font-mono font-bold text-[#E5EDF7] tabular-nums"
                                    >
                                      ${pkg.price_usd.toFixed(2)}
                                    </td>
                                    <td dir="ltr" className="py-2.5 px-3 font-mono tabular-nums">
                                      <span
                                        className={`font-semibold ${
                                          profit > 0
                                            ? "text-emerald-400"
                                            : "text-rose-400"
                                        }`}
                                      >
                                        {profit >= 0 ? "+" : ""}$
                                        {profit.toFixed(2)} ({pct >= 0 ? "+" : ""}
                                        {pct.toFixed(1)}%)
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-3">
                                      {isApi ? (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                                          ⚡ Bulk Epin
                                        </span>
                                      ) : isVault ? (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-[#334155] bg-[#182234] px-2.5 py-0.5 text-[11px] font-medium text-[#E5EDF7]">
                                          🔑{" "}
                                          {isAr
                                            ? `خزنة (${pkg.available_codes_count} متاح)`
                                            : `Vault (${pkg.available_codes_count})`}
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-[#243044] bg-[#182234] px-2.5 py-0.5 text-[11px] font-medium text-[#94A3B8]">
                                          ✋{" "}
                                          {isAr
                                            ? `يدوي (${pkg.manual_stock})`
                                            : `Manual (${pkg.manual_stock})`}
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-2.5 px-3 text-end">
                                      <button
                                        type="button"
                                        onClick={() => openEditPackage(pkg)}
                                        className="rounded-lg border border-[#334155] bg-[#182234] hover:bg-[#1E293B] px-3 py-1.5 text-[12px] font-semibold text-[#E5EDF7] transition-colors"
                                      >
                                        {isAr ? "تعديل" : "Edit"}
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* Mobile Sub-Cards (Zero horizontal overflow on 375px) */}
                        <div className="md:hidden space-y-2">
                          {prod.packages.map((pkg) => {
                            const isApi =
                              pkg.fulfillment_mode === "supplier_api";
                            const isVault =
                              pkg.fulfillment_mode === "vault" ||
                              (!isApi && prod.delivery_type === "digital_code");
                            const profit = pkg.price_usd - pkg.cost_usd;
                            const pct =
                              pkg.cost_usd > 0
                                ? (profit / pkg.cost_usd) * 100
                                : 0;

                            return (
                              <div
                                key={pkg.id}
                                className="rounded-xl border border-[#243044] bg-[#111827] p-3 space-y-2"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p className="text-[13px] font-bold text-[#E5EDF7]">
                                      {isAr ? pkg.label_ar : pkg.label_en}
                                    </p>
                                    <p className="text-[11px] text-[#94A3B8]">
                                      {isApi
                                        ? "⚡ Bulk Epin"
                                        : isVault
                                          ? `🔑 ${isAr ? "خزنة" : "Vault"} (${pkg.available_codes_count})`
                                          : `✋ ${isAr ? "يدوي" : "Manual"} (${pkg.manual_stock})`}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => openEditPackage(pkg)}
                                    className="rounded-lg border border-[#334155] bg-[#182234] px-2.5 py-1 text-[12px] font-semibold text-[#E5EDF7]"
                                  >
                                    {isAr ? "تعديل" : "Edit"}
                                  </button>
                                </div>
                                <div className="flex items-center justify-between text-[12px] font-mono tabular-nums pt-1 border-t border-[#243044]">
                                  <span className="text-[#94A3B8]" dir="ltr">
                                    C:${pkg.cost_usd.toFixed(2)} → S:$
                                    {pkg.price_usd.toFixed(2)}
                                  </span>
                                  <span
                                    dir="ltr"
                                    className={`font-semibold ${
                                      profit > 0
                                        ? "text-emerald-400"
                                        : "text-rose-400"
                                    }`}
                                  >
                                    {profit >= 0 ? "+" : ""}$
                                    {profit.toFixed(2)} ({pct.toFixed(1)}%)
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modals & Drawers */}
      <CategoriesManagerModal
        open={categoriesModalOpen}
        onClose={() => setCategoriesModalOpen(false)}
        categories={categories}
      />

      {productDrawerOpen && (
        <ProductDrawer
          key={editingProduct?.id || "new-product"}
          open={productDrawerOpen}
          onClose={() => setProductDrawerOpen(false)}
          product={editingProduct}
          categories={categories}
          nextSortOrder={products.length + 1}
        />
      )}

      {packageDrawerOpen && (
        <PackageDrawer
          key={editingPackage?.id || `new-pkg-${defaultPackageProductId}`}
          open={packageDrawerOpen}
          onClose={() => setPackageDrawerOpen(false)}
          pkg={editingPackage}
          defaultProductId={defaultPackageProductId}
          products={products}
        />
      )}

      {importerOpen && (
        <BulkEpinImporterModal
          onClose={() => setImporterOpen(false)}
          categories={categories}
          products={products}
        />
      )}

      <SyncPricesConfirmModal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        onComplete={() => router.refresh()}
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
      productName: isAr ? p.name_ar : p.name_en,
      label: `${isAr ? p.name_ar : p.name_en} — ${
        isAr ? pkg.label_ar : pkg.label_en
      }`,
    }))
  );

  const [selectedPkgId, setSelectedPkgId] = useState(
    packageOptions[0]?.pkg.id || ""
  );
  const [statusFilter, setStatusFilter] = useState<
    "available" | "claimed" | "all"
  >("available");
  const [addDrawerOpen, setAddDrawerOpen] = useState(false);
  const [drawerPkgId, setDrawerPkgId] = useState(
    packageOptions[0]?.pkg.id || ""
  );
  const [rawBulkText, setRawBulkText] = useState("");
  const [adding, setAdding] = useState(false);

  const claimedCountByPkg = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of digitalCodes) {
      if (c.status === "claimed") {
        map.set(c.package_id, (map.get(c.package_id) ?? 0) + 1);
      }
    }
    return map;
  }, [digitalCodes]);

  const filteredCodes = useMemo(
    () =>
      digitalCodes.filter((c) => {
        if (selectedPkgId && c.package_id !== selectedPkgId) return false;
        if (statusFilter !== "all" && c.status !== statusFilter) return false;
        return true;
      }),
    [digitalCodes, selectedPkgId, statusFilter]
  );

  const handleBulkAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drawerPkgId) return;
    setAdding(true);
    try {
      const res = await adminBulkAddCodesAction(drawerPkgId, rawBulkText, lang);
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setRawBulkText("");
      setSelectedPkgId(drawerPkgId);
      setAddDrawerOpen(false);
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
    <div className="space-y-5">
      {/* Stock Overview Header & Action */}
      <div className={`${ADMIN_CARD_CLS} p-4 flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-[14px] font-bold text-[#E5EDF7]">
              {isAr ? "مخزون خزنة الأكواد الفورية" : "Digital Key Vault Inventory"}
            </h2>
            <p className="text-[12px] text-[#94A3B8]">
              {isAr
                ? "استعراض أرصدة الباقات أولاً وإضافة الأكواد عبر نافذة جانبية منظمة."
                : "Overview stock by package and add bulk serials cleanly via drawer."}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={packageOptions.length === 0}
          onClick={() => {
            setDrawerPkgId(selectedPkgId || packageOptions[0]?.pkg.id || "");
            setAddDrawerOpen(true);
          }}
          className={ADMIN_BTN_PRIMARY_CLS}
        >
          <PackagePlus className="w-4 h-4" />
          <span>{isAr ? "إضافة أكواد" : "Add Keys"}</span>
        </button>
      </div>

      {/* Package Stock Table */}
      <div className={`${ADMIN_CARD_CLS} overflow-hidden`}>
        {packageOptions.length === 0 ? (
          <p className="p-8 text-center text-[13px] text-[#94A3B8]">
            {isAr
              ? "لا توجد باقات مضبوطة على وضع الخزنة (Vault) حالياً."
              : "No packages configured for Vault mode yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-[#243044] bg-[#131B29] text-[#94A3B8]">
                  <th className="py-3 px-4 text-start font-semibold">
                    {isAr ? "المنتج والباقة" : "Package"}
                  </th>
                  <th className="py-3 px-4 text-start font-semibold">
                    {isAr ? "الأكواد المتاحة" : "Available"}
                  </th>
                  <th className="py-3 px-4 text-start font-semibold">
                    {isAr ? "المسلّمة" : "Claimed"}
                  </th>
                  <th className="py-3 px-4 text-end font-semibold">
                    {isAr ? "إجراء" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#243044]/70">
                {packageOptions.map((opt) => {
                  const isSelected = selectedPkgId === opt.pkg.id;
                  const low =
                    opt.pkg.available_codes_count <= opt.pkg.low_stock_threshold;
                  return (
                    <tr
                      key={opt.pkg.id}
                      onClick={() => setSelectedPkgId(opt.pkg.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-emerald-500/10"
                          : "hover:bg-[#182234]/60"
                      }`}
                    >
                      <td className="py-3 px-4 font-semibold text-[#E5EDF7]">
                        {opt.label}
                      </td>
                      <td dir="ltr" className="py-3 px-4 font-mono tabular-nums">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[12px] font-bold ${
                            low
                              ? "border-rose-500/35 bg-rose-500/12 text-rose-300"
                              : "border-emerald-500/30 bg-emerald-500/12 text-emerald-300"
                          }`}
                        >
                          {opt.pkg.available_codes_count}
                        </span>
                      </td>
                      <td
                        dir="ltr"
                        className="py-3 px-4 font-mono text-[#94A3B8] tabular-nums"
                      >
                        {claimedCountByPkg.get(opt.pkg.id) ?? 0}
                      </td>
                      <td className="py-3 px-4 text-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDrawerPkgId(opt.pkg.id);
                            setAddDrawerOpen(true);
                          }}
                          className="rounded-lg border border-emerald-500/35 bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-300 px-3 py-1.5 text-[12px] font-semibold inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isAr ? "تعبئة" : "Refill"}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Selected Package Code List */}
      <div className={`${ADMIN_CARD_CLS} p-4 space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[14px] font-bold text-[#E5EDF7] flex items-center gap-2">
            <Box className="w-4 h-4 text-emerald-400" />
            <span>
              {isAr ? "سجل الأكواد للباقة المختارة" : "Codes for Selected Package"} (
              {filteredCodes.length})
            </span>
          </h3>
          <div className="flex gap-1.5">
            {(
              [
                { id: "available", labelAr: "المتاحة", labelEn: "Available" },
                { id: "claimed", labelAr: "المسلّمة", labelEn: "Claimed" },
                { id: "all", labelAr: "الكل", labelEn: "All" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                  statusFilter === f.id
                    ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300 font-semibold"
                    : "border-[#243044] bg-[#182234] text-[#94A3B8] hover:text-[#E5EDF7]"
                }`}
              >
                {isAr ? f.labelAr : f.labelEn}
              </button>
            ))}
          </div>
        </div>

        {filteredCodes.length === 0 ? (
          <p className="text-[13px] text-[#64748B] py-8 text-center">
            {isAr
              ? "لا توجد أكواد في هذا الفلتر."
              : "No codes match this filter."}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[380px] overflow-y-auto">
            {filteredCodes.map((row) => (
              <div
                key={row.id}
                className={`${ADMIN_SUBCARD_CLS} px-3.5 py-2.5 flex items-center justify-between gap-2`}
              >
                <div className="min-w-0">
                  <code
                    dir="ltr"
                    className="font-mono text-[12px] text-[#E5EDF7] block truncate"
                  >
                    {row.status === "available"
                      ? row.code
                      : `${row.code.slice(0, 4)}••••••${row.code.slice(-3)}`}
                  </code>
                  <span className="text-[11px] text-[#94A3B8]">
                    {row.status.toUpperCase()} ·{" "}
                    {new Date(row.created_at).toLocaleDateString("en-US")}
                  </span>
                </div>

                {row.status === "available" && (
                  <button
                    type="button"
                    onClick={async () => {
                      await adminRevokeDigitalCodeAction(row.id, lang);
                      router.refresh();
                    }}
                    className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 transition-colors shrink-0"
                    title={isAr ? "تعطيل الكود" : "Revoke key"}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Bulk Keys Slide-Over Drawer */}
      <AdminDrawer
        open={addDrawerOpen}
        onClose={() => setAddDrawerOpen(false)}
        title={isAr ? "إضافة أكواد رقمية للخزنة" : "Add Digital Keys to Vault"}
        subtitle={
          isAr
            ? "كود واحد في كل سطر — يتم تجاهل التكرارات تلقائياً."
            : "One serial per line — duplicates are automatically skipped."
        }
        footer={
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setAddDrawerOpen(false)}
              className={ADMIN_BTN_SECONDARY_CLS}
            >
              {isAr ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              form="admin-vault-add-form"
              disabled={adding || !drawerPkgId}
              className={ADMIN_BTN_PRIMARY_CLS}
            >
              {adding ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>{isAr ? "حفظ الأكواد" : "Store Keys"}</span>
            </button>
          </div>
        }
      >
        <form
          id="admin-vault-add-form"
          onSubmit={handleBulkAdd}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-[#94A3B8] block">
              {isAr ? "الباقة المستهدفة" : "Target Package"}
            </label>
            <select
              value={drawerPkgId}
              onChange={(e) => setDrawerPkgId(e.target.value)}
              className={ADMIN_INPUT_CLS}
            >
              {packageOptions.map((opt) => (
                <option key={opt.pkg.id} value={opt.pkg.id}>
                  {opt.label} ({opt.pkg.available_codes_count})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-[#94A3B8] block">
              {isAr ? "قائمة الأكواد" : "Serial Keys"}
            </label>
            <textarea
              rows={10}
              required
              dir="ltr"
              value={rawBulkText}
              onChange={(e) => setRawBulkText(e.target.value)}
              placeholder={"PSN-XXXX-YYYY-ZZZZ\nPSN-AAAA-BBBB-CCCC"}
              className={`${ADMIN_INPUT_CLS} font-mono text-emerald-300`}
            />
          </div>
        </form>
      </AdminDrawer>
    </div>
  );
}
