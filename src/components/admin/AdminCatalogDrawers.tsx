"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  FolderPlus,
  ImagePlus,
  KeyRound,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
  Zap,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_INPUT_CLS,
  ADMIN_SUBCARD_CLS,
  AdminDrawer,
  AdminModal,
} from "@/components/admin/AdminUi";
import {
  BulkEpinCatalogPickerModal,
  type PickedBulkEpinOffer,
} from "@/components/admin/BulkEpinCatalogPickerModal";
import {
  adminUploadProductImageAction,
  adminUpsertCategoryAction,
  adminUpsertPackageAction,
  adminUpsertProductAction,
} from "@/lib/actions/admin";
import type { AdminPackageItem, AdminProductItem } from "@/lib/data/admin";
import { extractAutoSearchKeyword } from "@/lib/suppliers/pricing";
import type { SupplierMetaConfig } from "@/lib/suppliers/types";
import type {
  DeliveryType,
  FulfillmentMode,
  ProductCustomField,
  StoreCategory,
} from "@/types/store";

function slugifyAscii(input: string, prefix: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);
  if (cleaned.length >= 2) return cleaned;
  return `${prefix}-${Date.now().toString(36).slice(-5)}`;
}

function deriveBrandTag(nameEn: string, nameAr: string): string {
  const ascii = nameEn.replace(/[^a-zA-Z0-9\s]/g, "").trim();
  if (ascii) {
    return ascii.slice(0, 12).toUpperCase();
  }
  const cleanAr = nameAr.trim().slice(0, 10);
  return cleanAr || "ADREN";
}

const PRESET_FIELDS: Array<{
  key: string;
  label_ar: string;
  label_en: string;
  placeholder: string;
}> = [
  {
    key: "player_id",
    label_ar: "معرّف اللاعب (Player ID)",
    label_en: "Player ID",
    placeholder: "e.g. 5123456789",
  },
  {
    key: "username",
    label_ar: "اسم المستخدم (Username)",
    label_en: "Username",
    placeholder: "@username",
  },
  {
    key: "email",
    label_ar: "البريد الإلكتروني (Email)",
    label_en: "Email Address",
    placeholder: "name@example.com",
  },
  {
    key: "server_id",
    label_ar: "السيرفر / المنطقة (Server/Zone)",
    label_en: "Server / Zone ID",
    placeholder: "e.g. 1234",
  },
];

export function CategoriesManagerModal({
  open,
  onClose,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  categories: StoreCategory[];
}) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [catAr, setCatAr] = useState("");
  const [catEn, setCatEn] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catSort, setCatSort] = useState(String((categories.length + 1) * 10));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const resolvedSlug = catSlug.trim() || slugifyAscii(catEn || catAr, "cat");
      const res = await adminUpsertCategoryAction(
        {
          slug: resolvedSlug,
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
      setCatAr("");
      setCatEn("");
      setCatSlug("");
      router.refresh();
      showToast(isAr ? "تم إضافة التصنيف بنجاح" : "Category added");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      title={isAr ? "إدارة تصنيفات المتجر" : "Store Categories"}
      subtitle={
        isAr
          ? "انقر على أي تصنيف لتفعيله أو إخفائه، أو أضف تصنيفاً جديداً."
          : "Toggle category visibility or add a new category."
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={async () => {
                const res = await adminUpsertCategoryAction(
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
                if (!res.ok) {
                  showToast(res.error, "error");
                  return;
                }
                router.refresh();
              }}
              className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                c.is_active
                  ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-300"
                  : "border-[#243044] bg-[#182234] text-[#64748B] line-through"
              }`}
            >
              {isAr ? c.name_ar : c.name_en}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSave}
          className={`${ADMIN_SUBCARD_CLS} p-4 space-y-3`}
        >
          <p className="text-[13px] font-bold text-[#E5EDF7] flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-emerald-400" />
            <span>{isAr ? "إضافة تصنيف جديد" : "Add New Category"}</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={catAr}
              onChange={(e) => setCatAr(e.target.value)}
              placeholder={isAr ? "الاسم بالعربية (مثل: ألعاب)" : "Arabic Name"}
              className={ADMIN_INPUT_CLS}
            />
            <input
              type="text"
              required
              dir="ltr"
              value={catEn}
              onChange={(e) => setCatEn(e.target.value)}
              placeholder="English Name (e.g. Games)"
              className={ADMIN_INPUT_CLS}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              dir="ltr"
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value)}
              placeholder={isAr ? "المعرف (اختياري - تلقائي)" : "Slug (auto if blank)"}
              className={ADMIN_INPUT_CLS}
            />
            <input
              type="number"
              dir="ltr"
              value={catSort}
              onChange={(e) => setCatSort(e.target.value)}
              placeholder="Sort Order"
              className={ADMIN_INPUT_CLS}
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className={`${ADMIN_BTN_PRIMARY_CLS} w-full`}
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isAr ? "حفظ التصنيف" : "Save Category"}</span>
          </button>
        </form>
      </div>
    </AdminModal>
  );
}

export function ProductDrawer({
  open,
  onClose,
  product,
  categories,
  nextSortOrder,
}: {
  open: boolean;
  onClose: () => void;
  product: AdminProductItem | null;
  categories: StoreCategory[];
  nextSortOrder: number;
}) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [nameAr, setNameAr] = useState(product?.name_ar || "");
  const [nameEn, setNameEn] = useState(product?.name_en || "");
  const [categoryId, setCategoryId] = useState(
    product?.category_id || categories[0]?.id || ""
  );
  const [subAr, setSubAr] = useState(product?.subtitle_ar || "");
  const [subEn, setSubEn] = useState(product?.subtitle_en || "");
  const [imageUrl, setImageUrl] = useState(product?.image_url || "");
  const [active, setActive] = useState(product ? product.is_active : true);
  const [featured, setFeatured] = useState(
    product ? product.is_featured : false
  );
  const [bestSeller, setBestSeller] = useState(
    product ? product.is_best_seller : false
  );
  const [customFields, setCustomFields] = useState<ProductCustomField[]>(() =>
    product && Array.isArray(product.custom_fields)
      ? product.custom_fields.map((f) => ({ ...f }))
      : []
  );

  // Advanced / Developer fields collapsed by default
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [slug, setSlug] = useState(product?.slug || "");
  const [brandTag, setBrandTag] = useState(product?.brand_tag || "");
  const [deliveryType, setDeliveryType] = useState<DeliveryType>(
    product?.delivery_type || "id_topup"
  );
  const [speedAr, setSpeedAr] = useState(product?.delivery_speed_ar || "فوري");
  const [speedEn, setSpeedEn] = useState(
    product?.delivery_speed_en || "Instant"
  );
  const [accentHex] = useState(product?.accent_hex || "#10B981");

  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);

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
      setImageUrl(res.publicUrl);
      showToast(isAr ? "تم رفع صورة المنتج" : "Image uploaded");
    } finally {
      setUploadingImg(false);
    }
  };

  const togglePresetField = (preset: (typeof PRESET_FIELDS)[number]) => {
    setCustomFields((prev) => {
      const exists = prev.some((f) => f.key === preset.key);
      if (exists) {
        return prev.filter((f) => f.key !== preset.key);
      }
      return [
        ...prev,
        {
          key: preset.key,
          label_ar: preset.label_ar,
          label_en: preset.label_en,
          placeholder: preset.placeholder,
          required: true,
          type: "text",
        },
      ];
    });
  };

  const addCustomFieldRow = () => {
    setCustomFields((prev) => [
      ...prev,
      {
        key: `field_${prev.length + 1}_${Date.now().toString(36).slice(-3)}`,
        label_ar: "",
        label_en: "",
        placeholder: "",
        required: true,
        type: "text",
      },
    ]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedFields = customFields
      .filter((f) => f.label_ar.trim() || f.label_en.trim())
      .map((f, idx) => ({
        ...f,
        key:
          f.key.trim() ||
          slugifyAscii(f.label_en || f.label_ar || `field_${idx + 1}`, "field").replace(
            /-/g,
            "_"
          ),
        label_ar: f.label_ar.trim() || f.label_en.trim(),
        label_en: f.label_en.trim() || f.label_ar.trim(),
      }));

    const resolvedSlug =
      slug.trim() || slugifyAscii(nameEn || nameAr, "product");
    const resolvedBrand =
      brandTag.trim() || deriveBrandTag(nameEn, nameAr);

    setSaving(true);
    try {
      const res = await adminUpsertProductAction(
        {
          id: product?.id,
          slug: resolvedSlug,
          categoryId,
          nameAr,
          nameEn,
          brandTag: resolvedBrand,
          subtitleAr: subAr,
          subtitleEn: subEn,
          deliveryType,
          deliverySpeedAr: speedAr || "فوري",
          deliverySpeedEn: speedEn || "Instant",
          imageUrl,
          accentHex: accentHex || "#10B981",
          surfaceTint: "#121821",
          customFields: cleanedFields,
          isFeatured: featured,
          isBestSeller: bestSeller,
          isActive: active,
          sortOrder: product?.sort_order ?? nextSortOrder,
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
        product
          ? isAr
            ? "تم تحديث المنتج بنجاح"
            : "Product updated"
          : isAr
            ? "تم إنشاء المنتج بنجاح"
            : "Product created"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminDrawer
      open={open}
      onClose={onClose}
      title={
        product
          ? isAr
            ? `تعديل: ${product.name_ar}`
            : `Edit: ${product.name_en}`
          : isAr
            ? "إضافة منتج جديد"
            : "Add New Product"
      }
      subtitle={
        isAr
          ? "ضبط المعلومات الأساسية والحقول المطلوبة من العميل عند الشراء."
          : "Configure core product info and required customer inputs."
      }
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className={ADMIN_BTN_SECONDARY_CLS}
          >
            {isAr ? "إلغاء" : "Cancel"}
          </button>
          <button
            type="submit"
            form="admin-product-drawer-form"
            disabled={saving}
            className={ADMIN_BTN_PRIMARY_CLS}
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isAr ? "حفظ المنتج" : "Save Product"}</span>
          </button>
        </div>
      }
    >
      <form
        id="admin-product-drawer-form"
        onSubmit={handleSave}
        className="space-y-6"
      >
        {/* Section 1: Basic Info */}
        <section className={`${ADMIN_SUBCARD_CLS} p-4 space-y-4`}>
          <h3 className="text-[13px] font-bold text-emerald-300">
            {isAr ? "1. المعلومات الأساسية" : "1. Basic Information"}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[#94A3B8] block">
                {isAr ? "اسم المنتج بالعربية *" : "Arabic Name *"}
              </label>
              <input
                type="text"
                required
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder={isAr ? "مثال: شدات ببجي موبايل" : "Arabic Name"}
                className={ADMIN_INPUT_CLS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[#94A3B8] block">
                {isAr ? "الاسم بالإنجليزية *" : "English Name *"}
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="PUBG Mobile UC"
                className={ADMIN_INPUT_CLS}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-[#94A3B8] block">
              {isAr ? "التصنيف *" : "Category *"}
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={ADMIN_INPUT_CLS}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {isAr ? c.name_ar : c.name_en}
                </option>
              ))}
            </select>
          </div>

          {/* Image Upload & Preview */}
          <div className="space-y-2">
            <label className="text-[12px] font-medium text-[#94A3B8] block">
              {isAr ? "صورة أو أيقونة المنتج" : "Product Image"}
            </label>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl border border-[#243044] bg-[#111827] flex items-center justify-center shrink-0 overflow-hidden">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt={nameEn || "Preview"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Sparkles className="w-5 h-5 text-emerald-400" />
                )}
              </div>
              <input
                type="text"
                dir="ltr"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or upload"
                className={ADMIN_INPUT_CLS}
              />
              <label className={`${ADMIN_BTN_SECONDARY_CLS} cursor-pointer shrink-0`}>
                {uploadingImg ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImagePlus className="w-4 h-4 text-emerald-400" />
                )}
                <span>{isAr ? "رفع" : "Upload"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="sr-only"
                  onChange={(e) => void handleImageUpload(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[#94A3B8] block">
                {isAr ? "وصف مختصر عربي" : "Subtitle (AR)"}
              </label>
              <input
                type="text"
                value={subAr}
                onChange={(e) => setSubAr(e.target.value)}
                placeholder={isAr ? "شحن فوري بالمعرّف 24/7" : "Subtitle AR"}
                className={ADMIN_INPUT_CLS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[#94A3B8] block">
                {isAr ? "وصف مختصر إنجليزي" : "Subtitle (EN)"}
              </label>
              <input
                type="text"
                dir="ltr"
                value={subEn}
                onChange={(e) => setSubEn(e.target.value)}
                placeholder="Instant ID top-up 24/7"
                className={ADMIN_INPUT_CLS}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1 text-[13px] text-[#E5EDF7]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="accent-emerald-500 w-4 h-4"
              />
              <span>{isAr ? "مفعّل في المتجر" : "Active"}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-emerald-500 w-4 h-4"
              />
              <span>{isAr ? "مميز (Hero)" : "Featured"}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={bestSeller}
                onChange={(e) => setBestSeller(e.target.checked)}
                className="accent-emerald-500 w-4 h-4"
              />
              <span>{isAr ? "الأكثر مبيعاً" : "Best Seller"}</span>
            </label>
          </div>
        </section>

        {/* Section 2: Visual Customer Input Builder */}
        <section className={`${ADMIN_SUBCARD_CLS} p-4 space-y-4`}>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h3 className="text-[13px] font-bold text-emerald-300">
                {isAr ? "2. الحقول المطلوبة من العميل" : "2. Customer Input Fields"}
              </h3>
              <p className="text-[12px] text-[#94A3B8] mt-0.5">
                {isAr
                  ? "فعّل البيانات التي يجب على المشتري إدخالها (اتركها فارغة للبطاقات الجاهزة)."
                  : "Enable fields buyers enter at checkout (leave empty for gift cards)."}
              </p>
            </div>
            <button
              type="button"
              onClick={addCustomFieldRow}
              className="rounded-lg border border-[#334155] bg-[#111827] hover:bg-[#1E293B] px-2.5 py-1.5 text-[12px] font-semibold text-emerald-300 inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? "حقل مخصص" : "Custom Field"}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESET_FIELDS.map((preset) => {
              const enabled = customFields.some((f) => f.key === preset.key);
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => togglePresetField(preset)}
                  className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    enabled
                      ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300"
                      : "border-[#243044] bg-[#111827] text-[#94A3B8] hover:text-[#E5EDF7]"
                  }`}
                >
                  {enabled ? "✓ " : "+ "}
                  {isAr ? preset.label_ar : preset.label_en}
                </button>
              );
            })}
          </div>

          {customFields.length > 0 && (
            <div className="space-y-2.5 pt-1">
              {customFields.map((field, idx) => (
                <div
                  key={`${field.key}-${idx}`}
                  className="rounded-xl border border-[#243044] bg-[#111827] p-3 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={field.label_ar}
                      onChange={(e) =>
                        setCustomFields((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label_ar: e.target.value } : item
                          )
                        )
                      }
                      placeholder={isAr ? "عنوان الحقل بالعربية" : "Arabic Label"}
                      className={ADMIN_INPUT_CLS}
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={field.label_en}
                      onChange={(e) =>
                        setCustomFields((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label_en: e.target.value } : item
                          )
                        )
                      }
                      placeholder="English Label"
                      className={ADMIN_INPUT_CLS}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={field.placeholder || ""}
                      onChange={(e) =>
                        setCustomFields((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, placeholder: e.target.value } : item
                          )
                        )
                      }
                      placeholder={isAr ? "نص توضيحي (Placeholder)" : "Placeholder"}
                      className={`${ADMIN_INPUT_CLS} flex-1 min-w-[160px]`}
                    />
                    <label className="inline-flex items-center gap-1.5 text-[12px] text-[#E5EDF7] px-2">
                      <input
                        type="checkbox"
                        checked={field.required !== false}
                        onChange={(e) =>
                          setCustomFields((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, required: e.target.checked } : item
                            )
                          )
                        }
                        className="accent-emerald-500"
                      />
                      <span>{isAr ? "إلزامي" : "Required"}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setCustomFields((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15 transition-colors"
                      aria-label={isAr ? "حذف الحقل" : "Remove field"}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 3: Collapsed Developer / Advanced Settings */}
        <section className="rounded-xl border border-[#243044] bg-[#0B0F17]">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between text-[13px] font-semibold text-[#94A3B8] hover:text-[#E5EDF7]"
          >
            <span>
              {isAr ? "إعدادات متقدمة (للمطورين)" : "Advanced Settings (Developers)"}
            </span>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showAdvanced && (
            <div className="px-4 pb-4 pt-1 space-y-3 border-t border-[#243044]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="space-y-1">
                  <label className="text-[11px] text-[#94A3B8] block">
                    Slug (Auto-generated if blank)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="pubg-uc"
                    className={`${ADMIN_INPUT_CLS} font-mono`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#94A3B8] block">
                    Brand Tag
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={brandTag}
                    onChange={(e) => setBrandTag(e.target.value)}
                    placeholder="PUBG"
                    className={`${ADMIN_INPUT_CLS} font-mono`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] text-[#94A3B8] block">
                    Delivery Type
                  </label>
                  <select
                    value={deliveryType}
                    onChange={(e) =>
                      setDeliveryType(e.target.value as DeliveryType)
                    }
                    className={ADMIN_INPUT_CLS}
                  >
                    <option value="id_topup">id_topup</option>
                    <option value="digital_code">digital_code</option>
                    <option value="external_api">external_api</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#94A3B8] block">
                    Speed (AR)
                  </label>
                  <input
                    type="text"
                    value={speedAr}
                    onChange={(e) => setSpeedAr(e.target.value)}
                    className={ADMIN_INPUT_CLS}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#94A3B8] block">
                    Speed (EN)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={speedEn}
                    onChange={(e) => setSpeedEn(e.target.value)}
                    className={ADMIN_INPUT_CLS}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-[#94A3B8] block">
                  {isAr ? "معاينة JSON للحقول" : "Custom Fields JSON"}
                </label>
                <pre
                  dir="ltr"
                  className="rounded-xl border border-[#243044] bg-[#111827] p-3 text-[11px] font-mono text-[#94A3B8] overflow-x-auto"
                >
                  {JSON.stringify(customFields, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </section>
      </form>
    </AdminDrawer>
  );
}

export function PackageDrawer({
  open,
  onClose,
  pkg,
  defaultProductId,
  products,
}: {
  open: boolean;
  onClose: () => void;
  pkg: AdminPackageItem | null;
  defaultProductId: string;
  products: AdminProductItem[];
}) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const targetProd =
    products.find((p) => p.id === (pkg?.product_id || defaultProductId)) ||
    products[0];
  const initialMode: FulfillmentMode = pkg
    ? pkg.fulfillment_mode || "manual"
    : targetProd?.delivery_type === "digital_code"
      ? "vault"
      : targetProd?.delivery_type === "external_api"
        ? "supplier_api"
        : "manual";

  const [productId, setProductId] = useState(
    pkg?.product_id || defaultProductId || targetProd?.id || ""
  );
  const [labelAr, setLabelAr] = useState(pkg?.label_ar || "");
  const [labelEn, setLabelEn] = useState(pkg?.label_en || "");
  const [costUsd, setCostUsd] = useState(pkg ? String(pkg.cost_usd) : "0.85");
  const [priceUsd, setPriceUsd] = useState(
    pkg ? String(pkg.price_usd) : "1.00"
  );
  const [showCustomVip, setShowCustomVip] = useState(
    Boolean(pkg?.silver_price_usd || pkg?.noir_price_usd)
  );
  const [silverPrice, setSilverPrice] = useState(
    pkg?.silver_price_usd ? String(pkg.silver_price_usd) : ""
  );
  const [noirPrice, setNoirPrice] = useState(
    pkg?.noir_price_usd ? String(pkg.noir_price_usd) : ""
  );

  const [fulfillmentMode, setFulfillmentMode] =
    useState<FulfillmentMode>(initialMode);
  const [manualStock, setManualStock] = useState(
    pkg ? String(pkg.manual_stock ?? 0) : "50"
  );
  const [lowThreshold, setLowThreshold] = useState(
    pkg ? String(pkg.low_stock_threshold ?? 5) : "5"
  );
  const [isPopular, setIsPopular] = useState(
    pkg ? Boolean(pkg.is_popular) : false
  );
  const [isActive, setIsActive] = useState(
    pkg ? Boolean(pkg.is_active) : true
  );

  const [supplierProvider, setSupplierProvider] = useState(
    pkg?.supplier_provider || "bulkepin"
  );
  const [supplierProductId, setSupplierProductId] = useState(
    pkg?.supplier_product_id || ""
  );
  const [maxSupplierCost, setMaxSupplierCost] = useState(
    pkg?.max_supplier_cost_usd !== null &&
      pkg?.max_supplier_cost_usd !== undefined
      ? String(pkg.max_supplier_cost_usd)
      : ""
  );
  const [autoFallback, setAutoFallback] = useState(
    pkg ? pkg.auto_fallback_to_manual !== false : true
  );
  const [supplierMetaJson, setSupplierMetaJson] = useState(
    JSON.stringify(pkg?.supplier_meta || { kind: "topups" }, null, 2)
  );

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [slug, setSlug] = useState(pkg?.slug || "");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const numericCost = Number(costUsd || 0);
  const numericPrice = Number(priceUsd || 0);
  const profitUsd = numericPrice - numericCost;
  const marginPct = numericCost > 0 ? (profitUsd / numericCost) * 100 : 0;

  let parsedOfferTitle = "";
  let parsedKind = "";
  try {
    const parsed = JSON.parse(supplierMetaJson || "{}") as SupplierMetaConfig;
    parsedOfferTitle = parsed.offer_name || "";
    parsedKind = parsed.kind || "";
  } catch {
    // ignore preview error
  }

  const handlePickedOffer = (picked: PickedBulkEpinOffer) => {
    setFulfillmentMode("supplier_api");
    setSupplierProvider("bulkepin");
    setSupplierProductId(picked.supplierProductId);
    setSupplierMetaJson(JSON.stringify(picked.supplierMeta, null, 2));
    if (picked.costUsd > 0) {
      setCostUsd(picked.costUsd.toFixed(4));
      if (!maxSupplierCost) {
        setMaxSupplierCost((picked.costUsd * 1.05).toFixed(4));
      }
    }
    if (!labelEn.trim()) setLabelEn(picked.offerName);
    if (!labelAr.trim()) setLabelAr(picked.offerName);
    showToast(
      isAr
        ? `تم ربط عرض Bulk Epin: ${picked.offerName}`
        : `Mapped Bulk Epin offer: ${picked.offerName}`
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    let parsedSupplierMeta: SupplierMetaConfig = {};
    if (fulfillmentMode === "supplier_api") {
      try {
        parsedSupplierMeta = JSON.parse(
          supplierMetaJson || "{}"
        ) as SupplierMetaConfig;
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

    const resolvedSlug =
      slug.trim() || slugifyAscii(labelEn || labelAr, "pkg");

    setSaving(true);
    try {
      const res = await adminUpsertPackageAction(
        {
          id: pkg?.id,
          productId,
          slug: resolvedSlug,
          labelAr,
          labelEn,
          priceUsd: Number(priceUsd),
          silverPriceUsd:
            showCustomVip && silverPrice ? Number(silverPrice) : null,
          noirPriceUsd: showCustomVip && noirPrice ? Number(noirPrice) : null,
          costUsd: Number(costUsd || 0),
          manualStock: Number(manualStock || 0),
          lowStockThreshold: Number(lowThreshold || 5),
          isPopular,
          isActive,
          sortOrder: pkg?.sort_order ?? 1,
          fulfillmentMode,
          supplierProvider:
            fulfillmentMode === "supplier_api" ? supplierProvider : null,
          supplierProductId:
            fulfillmentMode === "supplier_api" ? supplierProductId : null,
          supplierMeta:
            fulfillmentMode === "supplier_api" ? parsedSupplierMeta : undefined,
          maxSupplierCostUsd:
            fulfillmentMode === "supplier_api" && maxSupplierCost
              ? Number(maxSupplierCost)
              : null,
          autoFallbackToManual: autoFallback,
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
        pkg
          ? isAr
            ? "تم تحديث الباقة بنجاح"
            : "Package updated"
          : isAr
            ? "تمت إضافة الباقة بنجاح"
            : "Package created"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AdminDrawer
        open={open}
        onClose={onClose}
        title={
          pkg
            ? isAr
              ? `تعديل الباقة: ${pkg.label_ar}`
              : `Edit Package: ${pkg.label_en}`
            : isAr
              ? "إضافة باقة جديدة"
              : "Add Package Tier"
        }
        subtitle={
          products.find((p) => p.id === productId)?.[isAr ? "name_ar" : "name_en"] ||
          ""
        }
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className={ADMIN_BTN_SECONDARY_CLS}
            >
              {isAr ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              form="admin-package-drawer-form"
              disabled={saving}
              className={ADMIN_BTN_PRIMARY_CLS}
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isAr ? "حفظ الباقة" : "Save Package"}</span>
            </button>
          </div>
        }
      >
        <form
          id="admin-package-drawer-form"
          onSubmit={handleSave}
          className="space-y-6"
        >
          {/* Section 1: Name & Pricing */}
          <section className={`${ADMIN_SUBCARD_CLS} p-4 space-y-4`}>
            <h3 className="text-[13px] font-bold text-emerald-300">
              {isAr ? "1. الاسم والتسعير" : "1. Name & Pricing"}
            </h3>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[#94A3B8] block">
                {isAr ? "المنتج المرتبط *" : "Product *"}
              </label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className={ADMIN_INPUT_CLS}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {isAr ? p.name_ar : p.name_en}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[#94A3B8] block">
                  {isAr ? "اسم الباقة عربي *" : "Arabic Label *"}
                </label>
                <input
                  type="text"
                  required
                  value={labelAr}
                  onChange={(e) => setLabelAr(e.target.value)}
                  placeholder={isAr ? "مثال: 660 شدة" : "Arabic Label"}
                  className={ADMIN_INPUT_CLS}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[#94A3B8] block">
                  {isAr ? "الاسم بالإنجليزية *" : "English Label *"}
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={labelEn}
                  onChange={(e) => setLabelEn(e.target.value)}
                  placeholder="660 UC"
                  className={ADMIN_INPUT_CLS}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[#94A3B8] block">
                  {isAr ? "التكلفة ($) *" : "Cost USD *"}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  dir="ltr"
                  value={costUsd}
                  onChange={(e) => setCostUsd(e.target.value)}
                  className={`${ADMIN_INPUT_CLS} font-mono`}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[#94A3B8] block">
                  {isAr ? "سعر البيع ($) *" : "Retail Price USD *"}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  dir="ltr"
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(e.target.value)}
                  className={`${ADMIN_INPUT_CLS} font-mono`}
                />
              </div>
            </div>

            {/* Live Net Profit Preview */}
            <div
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between text-[13px] ${
                profitUsd > 0
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-rose-500/35 bg-rose-500/12 text-rose-300"
              }`}
            >
              <span className="font-medium">
                {isAr ? "صافي الربح المتوقع" : "Estimated Net Profit"}
              </span>
              <span dir="ltr" className="font-mono font-bold tabular-nums">
                {profitUsd >= 0 ? "+" : ""}
                ${profitUsd.toFixed(2)} (
                {marginPct >= 0 ? "+" : ""}
                {marginPct.toFixed(1)}%)
              </span>
            </div>

            {/* Optional Custom VIP Pricing */}
            <div className="pt-1 space-y-3">
              <label className="inline-flex items-center gap-2 text-[13px] text-[#94A3B8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showCustomVip}
                  onChange={(e) => setShowCustomVip(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4"
                />
                <span>
                  {isAr
                    ? "تسعير VIP مخصص (تلقائي افتراضياً)"
                    : "Custom VIP Pricing (Auto by default)"}
                </span>
              </label>

              {showCustomVip && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[12px] text-[#94A3B8] block">
                      Silver ($)
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      dir="ltr"
                      value={silverPrice}
                      onChange={(e) => setSilverPrice(e.target.value)}
                      placeholder="auto"
                      className={`${ADMIN_INPUT_CLS} font-mono`}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[12px] text-[#94A3B8] block">
                      Emerald Noir ($)
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      dir="ltr"
                      value={noirPrice}
                      onChange={(e) => setNoirPrice(e.target.value)}
                      placeholder="auto"
                      className={`${ADMIN_INPUT_CLS} font-mono`}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-[13px] text-[#E5EDF7]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4"
                />
                <span>{isAr ? "مفعّلة" : "Active"}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPopular}
                  onChange={(e) => setIsPopular(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4"
                />
                <span>{isAr ? "الأكثر طلباً" : "Popular Badge"}</span>
              </label>
            </div>
          </section>

          {/* Section 2: Fulfillment Mode & Supplier */}
          <section className={`${ADMIN_SUBCARD_CLS} p-4 space-y-4`}>
            <h3 className="text-[13px] font-bold text-emerald-300">
              {isAr ? "2. آلية التنفيذ والمورد" : "2. Fulfillment & Supplier"}
            </h3>

            {/* 3-Option Visual Segmented Selector */}
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#243044] bg-[#111827] p-1.5">
              {(
                [
                  {
                    id: "vault" as const,
                    labelAr: "🔑 خزنة الأكواد",
                    labelEn: "🔑 Code Vault",
                  },
                  {
                    id: "supplier_api" as const,
                    labelAr: "⚡ مورد API تلقائي",
                    labelEn: "⚡ Supplier API",
                  },
                  {
                    id: "manual" as const,
                    labelAr: "✋ تنفيذ يدوي",
                    labelEn: "✋ Manual Ops",
                  },
                ] as const
              ).map((opt) => {
                const selected = fulfillmentMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFulfillmentMode(opt.id)}
                    className={`rounded-lg py-2 px-2 text-[12px] font-bold text-center transition-colors ${
                      selected
                        ? "bg-emerald-500 text-[#052E16]"
                        : "text-[#94A3B8] hover:text-[#E5EDF7] hover:bg-[#182234]"
                    }`}
                  >
                    {isAr ? opt.labelAr : opt.labelEn}
                  </button>
                );
              })}
            </div>

            {fulfillmentMode === "vault" && (
              <div className="rounded-xl border border-[#243044] bg-[#111827] p-3.5 space-y-3">
                <div className="flex items-start gap-2.5 text-[13px] text-[#94A3B8]">
                  <KeyRound className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {isAr
                      ? "يتم سحب الكود تلقائياً من تبويب خزنة الأكواد فور الدفع."
                      : "Codes are claimed atomically from the Code Vault upon checkout."}
                  </span>
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] text-[#94A3B8] block">
                    {isAr ? "تنبيه انخفاض الأكواد عند" : "Low Stock Alert At"}
                  </label>
                  <input
                    type="number"
                    dir="ltr"
                    value={lowThreshold}
                    onChange={(e) => setLowThreshold(e.target.value)}
                    className={`${ADMIN_INPUT_CLS} font-mono`}
                  />
                </div>
              </div>
            )}

            {fulfillmentMode === "manual" && (
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#243044] bg-[#111827] p-3.5">
                <div className="space-y-1">
                  <label className="text-[12px] text-[#94A3B8] block">
                    {isAr ? "المخزون المتاح" : "Manual Stock"}
                  </label>
                  <input
                    type="number"
                    dir="ltr"
                    value={manualStock}
                    onChange={(e) => setManualStock(e.target.value)}
                    className={`${ADMIN_INPUT_CLS} font-mono`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] text-[#94A3B8] block">
                    {isAr ? "تنبيه الانخفاض" : "Low Stock Alert"}
                  </label>
                  <input
                    type="number"
                    dir="ltr"
                    value={lowThreshold}
                    onChange={(e) => setLowThreshold(e.target.value)}
                    className={`${ADMIN_INPUT_CLS} font-mono`}
                  />
                </div>
              </div>
            )}

            {fulfillmentMode === "supplier_api" && (
              <div className="rounded-xl border border-[#243044] bg-[#111827] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <p className="text-[13px] font-bold text-[#E5EDF7] flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-emerald-400" />
                      <span>Bulk Epin API</span>
                    </p>
                    <p className="text-[12px] text-[#94A3B8]">
                      {parsedOfferTitle || supplierProductId
                        ? `${parsedOfferTitle || supplierProductId}${
                            parsedKind ? ` (${parsedKind})` : ""
                          }`
                        : isAr
                          ? "لم يتم اختيار عرض من الكتالوج بعد"
                          : "No offer selected yet"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 px-3.5 py-2 text-[13px] font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Search className="w-4 h-4" />
                    <span>
                      {isAr ? "اختيار من كتالوج Bulk Epin" : "Browse Bulk Epin"}
                    </span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[#94A3B8] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {isAr
                        ? "الحد الأقصى للتكلفة — Margin Guard ($)"
                        : "Max Supplier Cost Guard ($)"}
                    </span>
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    dir="ltr"
                    value={maxSupplierCost}
                    onChange={(e) => setMaxSupplierCost(e.target.value)}
                    placeholder={
                      isAr
                        ? "اتركه فارغاً للتنفيذ التلقائي بأقل من 98% من سعر البيع"
                        : "Blank = auto guard below 98% of selling price"
                    }
                    className={`${ADMIN_INPUT_CLS} font-mono`}
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-[13px] text-[#E5EDF7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoFallback}
                    onChange={(e) => setAutoFallback(e.target.checked)}
                    className="accent-emerald-500 w-4 h-4"
                  />
                  <span>
                    {isAr
                      ? "تحويل للتنفيذ اليدوي عند تعطل المورد (بدلاً من الاسترداد الفوري)"
                      : "Fallback to manual queue if supplier fails"}
                  </span>
                </label>
              </div>
            )}
          </section>

          {/* Collapsed Advanced / Developer Options */}
          <section className="rounded-xl border border-[#243044] bg-[#0B0F17]">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="w-full px-4 py-3 flex items-center justify-between text-[13px] font-semibold text-[#94A3B8] hover:text-[#E5EDF7]"
            >
              <span className="inline-flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" />
                <span>
                  {isAr
                    ? "إعدادات متقدمة (للمطورين)"
                    : "Advanced Settings (Developers)"}
                </span>
              </span>
              {showAdvanced ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {showAdvanced && (
              <div className="px-4 pb-4 pt-2 space-y-3 border-t border-[#243044]">
                <div className="space-y-1">
                  <label className="text-[11px] text-[#94A3B8] block">
                    Package Slug
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="auto-generated-slug"
                    className={`${ADMIN_INPUT_CLS} font-mono`}
                  />
                </div>

                {fulfillmentMode === "supplier_api" && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] text-[#94A3B8] block">
                          Provider
                        </label>
                        <select
                          value={supplierProvider}
                          onChange={(e) => setSupplierProvider(e.target.value)}
                          className={ADMIN_INPUT_CLS}
                        >
                          <option value="bulkepin">bulkepin</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-[#94A3B8] block">
                          supplier_product_id
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={supplierProductId}
                          onChange={(e) => setSupplierProductId(e.target.value)}
                          className={`${ADMIN_INPUT_CLS} font-mono`}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-[#94A3B8] block">
                        supplier_meta JSON
                      </label>
                      <textarea
                        rows={4}
                        dir="ltr"
                        value={supplierMetaJson}
                        onChange={(e) => setSupplierMetaJson(e.target.value)}
                        className={`${ADMIN_INPUT_CLS} font-mono text-[12px]`}
                      />
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        </form>
      </AdminDrawer>

      {pickerOpen && (() => {
        const selectedProd =
          products.find((p) => p.id === productId) || targetProd;
        const autoKw = extractAutoSearchKeyword(selectedProd?.name_en || "");
        const autoKind =
          selectedProd?.delivery_type === "digital_code"
            ? "giftcards"
            : selectedProd?.slug?.includes("telegram-stars")
              ? "telegram-stars"
              : selectedProd?.slug?.includes("telegram-premium")
                ? "telegram-premium"
                : "topups";
        return (
          <BulkEpinCatalogPickerModal
            open
            lang={lang}
            defaultSearch={autoKw}
            defaultKind={autoKind}
            onClose={() => setPickerOpen(false)}
            onSelectOffer={handlePickedOffer}
          />
        );
      })()}
    </>
  );
}
