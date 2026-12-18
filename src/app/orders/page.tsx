import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireCustomerPage } from "@/lib/auth/guards";
import { OrdersClient } from "@/components/orders/OrdersClient";
import type { ClaimedCodeRecord, OrderRecord } from "@/types/store";

const SAFE_ORDER_COLUMNS =
  "id, order_number, user_id, product_id, package_id, quantity, product_name_ar, product_name_en, package_label_ar, package_label_en, delivery_type, unit_price_usd, total_price_usd, exchange_rate_snapshot, vip_tier_snapshot, target_inputs, status, delivery_note, rejection_reason, refunded_at, processed_at, created_at";

export default async function OrdersPage() {
  const ctx = await requireCustomerPage("/orders");
  const supabase = await createServerSupabaseClient();

  const [ordersRes, codesRes, prodsRes] = await Promise.all([
    supabase
      .from("orders")
      .select(SAFE_ORDER_COLUMNS)
      .eq("user_id", ctx.user!.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("digital_codes")
      .select("id, code, claimed_order_id, claimed_at")
      .eq("claimed_by", ctx.user!.id)
      .eq("status", "claimed"),
    supabase.from("products").select("id, slug, image_url"),
  ]);

  const prodMeta = new Map(
    (prodsRes.data ?? []).map((p) => [
      p.id,
      { slug: p.slug as string, image: (p.image_url as string) || "" },
    ])
  );

  const codesByOrder = new Map<string, ClaimedCodeRecord[]>();
  for (const row of codesRes.data ?? []) {
    if (!row.claimed_order_id) continue;
    const arr = codesByOrder.get(row.claimed_order_id) ?? [];
    arr.push({
      id: row.id,
      code: row.code,
      claimed_at: row.claimed_at,
    });
    codesByOrder.set(row.claimed_order_id, arr);
  }

  const orders: OrderRecord[] = (ordersRes.data ?? []).map((o) => {
    const meta = prodMeta.get(o.product_id);
    return {
      id: o.id,
      order_number: o.order_number,
      user_id: o.user_id,
      product_id: o.product_id,
      package_id: o.package_id,
      quantity: Number(o.quantity ?? 1),
      product_name_ar: o.product_name_ar,
      product_name_en: o.product_name_en,
      package_label_ar: o.package_label_ar,
      package_label_en: o.package_label_en,
      delivery_type: o.delivery_type,
      unit_price_usd: Number(o.unit_price_usd),
      total_price_usd: Number(o.total_price_usd),
      exchange_rate_snapshot: Number(o.exchange_rate_snapshot),
      vip_tier_snapshot: o.vip_tier_snapshot,
      target_inputs: (o.target_inputs as Record<string, string>) || {},
      status: o.status,
      delivery_note: o.delivery_note ?? "",
      rejection_reason: o.rejection_reason ?? "",
      refunded_at: o.refunded_at,
      processed_at: o.processed_at,
      created_at: o.created_at,
      codes: codesByOrder.get(o.id) ?? [],
      product_slug: meta?.slug ?? "",
      product_image: meta?.image ?? "",
    };
  });

  return <OrdersClient orders={orders} />;
}
