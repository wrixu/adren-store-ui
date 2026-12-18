import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const admin = createAdminClient();

  const [catRes, prodRes, pkgRes, stockRes] = await Promise.all([
    admin.from("categories").select("id, slug, name_ar, name_en").eq("is_active", true).order("sort_order"),
    admin
      .from("products")
      .select("id, slug, category_id, name_ar, name_en, brand_tag, delivery_type, custom_fields")
      .eq("is_active", true)
      .order("sort_order"),
    admin
      .from("product_packages")
      .select("id, product_id, slug, label_ar, label_en, price_usd, manual_stock")
      .eq("is_active", true)
      .order("sort_order"),
    admin.rpc("get_package_stock_counts"),
  ]);

  if (prodRes.error || pkgRes.error) {
    return NextResponse.json({ error: "Failed to load catalog" }, { status: 500 });
  }

  const stockMap = new Map<string, number>();
  for (const row of stockRes.data ?? []) {
    stockMap.set(row.package_id, Number(row.available_count ?? 0));
  }

  const categories = new Map((catRes.data ?? []).map((c) => [c.id, c.slug]));
  const packagesByProduct = new Map<string, unknown[]>();
  for (const pkg of pkgRes.data ?? []) {
    const arr = packagesByProduct.get(pkg.product_id) ?? [];
    arr.push({
      id: pkg.id,
      slug: pkg.slug,
      label_ar: pkg.label_ar,
      label_en: pkg.label_en,
      price_usd: Number(pkg.price_usd),
      available_stock: stockMap.get(pkg.id) ?? Number(pkg.manual_stock ?? 0),
    });
    packagesByProduct.set(pkg.product_id, arr);
  }

  const catalog = (prodRes.data ?? []).map((p) => ({
    id: p.id,
    slug: p.slug,
    category: categories.get(p.category_id) ?? "uncategorized",
    name_ar: p.name_ar,
    name_en: p.name_en,
    brand_tag: p.brand_tag,
    delivery_type: p.delivery_type,
    custom_fields: p.custom_fields,
    packages: packagesByProduct.get(p.id) ?? [],
  }));

  return NextResponse.json({ products: catalog });
}
