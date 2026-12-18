import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fulfillOrderViaSupplier } from "@/lib/suppliers/router";
import { notifyAdminLowStock, notifyAdminNewOrder } from "@/lib/telegram";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token || !token.startsWith("adr_live_")) {
    return NextResponse.json(
      { error: "Missing or invalid Bearer API key" },
      { status: 401 }
    );
  }

  const keyHash = crypto.createHash("sha256").update(token).digest("hex");
  const admin = createAdminClient();

  const { data: keyRow } = await admin
    .from("api_keys")
    .select("id, user_id, is_active, profiles!inner(id, email, is_banned)")
    .eq("key_hash", keyHash)
    .eq("is_active", true)
    .maybeSingle();

  if (!keyRow) {
    return NextResponse.json({ error: "Invalid or revoked API key" }, { status: 401 });
  }

  const profileObj = Array.isArray(keyRow.profiles)
    ? keyRow.profiles[0]
    : keyRow.profiles;
  if (!profileObj || profileObj.is_banned) {
    return NextResponse.json({ error: "Account restricted" }, { status: 403 });
  }

  let body: {
    package_id?: string;
    package_slug?: string;
    quantity?: number;
    target_inputs?: Record<string, string>;
    idempotency_key?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  let packageId = (body.package_id || "").trim();
  if (!packageId && body.package_slug) {
    const { data: pkgLookup } = await admin
      .from("product_packages")
      .select("id")
      .eq("slug", body.package_slug.trim())
      .eq("is_active", true)
      .maybeSingle();
    if (pkgLookup?.id) packageId = pkgLookup.id;
  }

  const idempotencyKey = (body.idempotency_key || "").trim();
  const quantity = Math.max(1, Math.min(20, Number(body.quantity || 1)));

  if (!packageId || idempotencyKey.length < 6) {
    return NextResponse.json(
      { error: "package_id (or package_slug) and idempotency_key (>=6 chars) are required" },
      { status: 400 }
    );
  }

  const { data, error } = await admin.rpc("place_order_via_api", {
    p_user_id: keyRow.user_id,
    p_package_id: packageId,
    p_quantity: quantity,
    p_target_inputs: body.target_inputs || {},
    p_idempotency_key: idempotencyKey,
  });

  if (error) {
    const msg = error.message || "Order execution failed";
    const status = msg.includes("INSUFFICIENT_BALANCE")
      ? 402
      : msg.includes("INSUFFICIENT_STOCK")
      ? 409
      : 400;
    return NextResponse.json({ error: msg }, { status });
  }

  await admin
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", keyRow.id);

  const created = Array.isArray(data?.orders) ? data.orders[0] : null;
  let balanceUsd = Number(data?.balance_usd ?? 0);

  if (created && !data?.replayed) {
    if (created.fulfillment_mode === "supplier_api") {
      const routeRes = await fulfillOrderViaSupplier(created.id, {
        source: "RESELLER_API",
      });
      created.status = routeRes.status;
      if (routeRes.codes && routeRes.codes.length > 0) {
        created.codes = routeRes.codes;
      }
      if (routeRes.status === "rejected") {
        const { data: latestProfile } = await admin
          .from("profiles")
          .select("balance_usd")
          .eq("id", keyRow.user_id)
          .maybeSingle();
        if (latestProfile?.balance_usd !== undefined) {
          balanceUsd = Number(latestProfile.balance_usd);
        }
      }
    } else {
      const alerts: Promise<void>[] = [
        (async () => {
          const ref = await notifyAdminNewOrder({
            orderNumber: created.order_number,
            userEmail: profileObj.email,
            productName: created.product_name_ar,
            packageLabel: created.package_label_ar,
            totalUsd: Number(created.total_price_usd),
            deliveryType: created.delivery_type,
            status: created.status,
            targetInputs: created.target_inputs,
            source: "RESELLER_API",
          });
          if (ref) {
            await admin
              .from("orders")
              .update({
                telegram_chat_id: ref.chatId,
                telegram_thread_id: ref.threadId,
                telegram_message_id: ref.messageId,
              })
              .eq("id", created.id);
          }
        })(),
      ];
      if (created.low_stock_alert) {
        alerts.push(
          notifyAdminLowStock({
            productName: created.product_name_ar,
            packageLabel: created.package_label_ar,
            remainingStock: Number(created.remaining_stock ?? 0),
          }).then(() => undefined)
        );
      }
      await Promise.allSettled(alerts);
    }
  }

  // Strip internal routing hints from public Reseller API response
  const sanitizedOrder = created
    ? {
        id: created.id,
        order_number: created.order_number,
        status: created.status,
        delivery_type: created.delivery_type,
        product_name_ar: created.product_name_ar,
        product_name_en: created.product_name_en,
        package_label_ar: created.package_label_ar,
        package_label_en: created.package_label_en,
        total_price_usd: created.total_price_usd,
        target_inputs: created.target_inputs,
        codes: created.codes || [],
      }
    : null;

  return NextResponse.json(
    {
      replayed: Boolean(data?.replayed),
      balance_usd: balanceUsd,
      order: sanitizedOrder,
    },
    { status: data?.replayed ? 200 : 201 }
  );
}
