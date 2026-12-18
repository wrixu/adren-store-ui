import { createServerSupabaseClient } from "@/lib/supabase/server";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import type {
  LiveDispatchRecord,
  StoreCategory,
  StorePackage,
  StoreProduct,
  StoreSettings,
  TopBuyerRecord,
} from "@/types/store";

export async function getPublicStoreSettings(): Promise<StoreSettings> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("store_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (!data) return DEFAULT_STORE_SETTINGS;

  return {
    usd_to_syp_rate: Number(data.usd_to_syp_rate ?? 15200),
    store_name_ar: data.store_name_ar ?? DEFAULT_STORE_SETTINGS.store_name_ar,
    store_name_en: data.store_name_en ?? DEFAULT_STORE_SETTINGS.store_name_en,
    hero_banner_title_ar:
      data.hero_banner_title_ar ?? DEFAULT_STORE_SETTINGS.hero_banner_title_ar,
    hero_banner_title_en:
      data.hero_banner_title_en ?? DEFAULT_STORE_SETTINGS.hero_banner_title_en,
    hero_banner_subtitle_ar:
      data.hero_banner_subtitle_ar ??
      DEFAULT_STORE_SETTINGS.hero_banner_subtitle_ar,
    hero_banner_subtitle_en:
      data.hero_banner_subtitle_en ??
      DEFAULT_STORE_SETTINGS.hero_banner_subtitle_en,
    promo_banner_enabled: Boolean(data.promo_banner_enabled),
    promo_banner_text_ar: data.promo_banner_text_ar ?? "",
    promo_banner_text_en: data.promo_banner_text_en ?? "",
    live_ticker_enabled: Boolean(data.live_ticker_enabled),
    telegram_support_url: data.telegram_support_url ?? "",
    whatsapp_support_number: data.whatsapp_support_number ?? "",
    faq_content: Array.isArray(data.faq_content) ? data.faq_content : [],
    terms_content_ar: data.terms_content_ar ?? "",
    terms_content_en: data.terms_content_en ?? "",
    refund_policy_ar: data.refund_policy_ar ?? "",
    refund_policy_en: data.refund_policy_en ?? "",
  };
}

export async function getPublicCatalog(): Promise<{
  categories: StoreCategory[];
  products: StoreProduct[];
  topBuyers: TopBuyerRecord[];
  liveDispatches: LiveDispatchRecord[];
}> {
  const supabase = await createServerSupabaseClient();

  const [catRes, prodRes, pkgRes, stockRes, buyersRes, dispatchRes] =
    await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("product_packages")
        .select(
          "id, product_id, slug, label_ar, label_en, price_usd, silver_price_usd, noir_price_usd, manual_stock, low_stock_threshold, is_popular, is_active, sort_order, fulfillment_mode"
        )
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase.rpc("get_package_stock_counts"),
      supabase.rpc("get_top_buyers", { p_limit: 10 }),
      supabase.rpc("get_recent_live_dispatches", { p_limit: 6 }),
    ]);

  const categories: StoreCategory[] = (catRes.data ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    name_ar: c.name_ar,
    name_en: c.name_en,
    sort_order: Number(c.sort_order ?? 0),
    is_active: Boolean(c.is_active),
  }));

  const categorySlugById = new Map(categories.map((c) => [c.id, c.slug]));
  const stockByPackageId = new Map<string, number>();
  for (const row of stockRes.data ?? []) {
    stockByPackageId.set(row.package_id, Number(row.available_count ?? 0));
  }

  const packagesByProductId = new Map<string, StorePackage[]>();
  for (const row of pkgRes.data ?? []) {
    const pkg: StorePackage = {
      id: row.id,
      product_id: row.product_id,
      slug: row.slug,
      label_ar: row.label_ar,
      label_en: row.label_en,
      price_usd: Number(row.price_usd),
      silver_price_usd:
        row.silver_price_usd !== null ? Number(row.silver_price_usd) : null,
      noir_price_usd:
        row.noir_price_usd !== null ? Number(row.noir_price_usd) : null,
      manual_stock: Number(row.manual_stock ?? 0),
      low_stock_threshold: Number(row.low_stock_threshold ?? 5),
      available_stock:
        stockByPackageId.get(row.id) ?? Number(row.manual_stock ?? 0),
      is_popular: Boolean(row.is_popular),
      is_active: Boolean(row.is_active),
      sort_order: Number(row.sort_order ?? 0),
      fulfillment_mode: row.fulfillment_mode || "manual",
    };
    const arr = packagesByProductId.get(row.product_id) ?? [];
    arr.push(pkg);
    packagesByProductId.set(row.product_id, arr);
  }

  const products: StoreProduct[] = (prodRes.data ?? [])
    .map((row) => ({
      id: row.id,
      slug: row.slug,
      category_id: row.category_id,
      category_slug: categorySlugById.get(row.category_id) ?? "all",
      name_ar: row.name_ar,
      name_en: row.name_en,
      brand_tag: row.brand_tag,
      subtitle_ar: row.subtitle_ar ?? "",
      subtitle_en: row.subtitle_en ?? "",
      delivery_type: row.delivery_type,
      delivery_speed_ar: row.delivery_speed_ar ?? "",
      delivery_speed_en: row.delivery_speed_en ?? "",
      image_url: row.image_url ?? "",
      accent_hex: row.accent_hex ?? "#10B981",
      surface_tint: row.surface_tint ?? "#121821",
      custom_fields: Array.isArray(row.custom_fields) ? row.custom_fields : [],
      is_featured: Boolean(row.is_featured),
      is_best_seller: Boolean(row.is_best_seller),
      is_active: Boolean(row.is_active),
      sort_order: Number(row.sort_order ?? 0),
      packages: packagesByProductId.get(row.id) ?? [],
    }))
    .filter((p) => p.packages.length > 0);

  const topBuyers: TopBuyerRecord[] = (
    (buyersRes.data as TopBuyerRecord[] | null) ?? []
  ).map((b: TopBuyerRecord) => ({
    rank: Number(b.rank),
    masked_handle: b.masked_handle,
    vip_tier: b.vip_tier,
    orders_count: Number(b.orders_count),
    total_spent_usd: Number(b.total_spent_usd),
  }));

  const liveDispatches: LiveDispatchRecord[] = (
    (dispatchRes.data as LiveDispatchRecord[] | null) ?? []
  ).map((d: LiveDispatchRecord) => ({
    order_number: d.order_number,
    product_name_ar: d.product_name_ar,
    product_name_en: d.product_name_en,
    package_label_ar: d.package_label_ar,
    package_label_en: d.package_label_en,
    created_at: d.created_at,
  }));

  return { categories, products, topBuyers, liveDispatches };
}
