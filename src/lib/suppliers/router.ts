import { createAdminClient } from "@/lib/supabase/admin";
import { bulkEpinAdapter, buildBulkEpinOrderParams, normalizeBulkEpinMeta } from "@/lib/suppliers/bulkepin";
import type { SupplierAdapter } from "@/lib/suppliers/types";
import {
  notifyAdminMarginGuardAlert,
  notifyAdminNewOrder,
  notifyAdminSupplierAlert,
  updateOrderOpsMessage,
  type TelegramMessageRef,
} from "@/lib/telegram";
import type { OrderStatus } from "@/types/store";

function getSupplierAdapter(provider: string | null | undefined): SupplierAdapter | null {
  const key = (provider || "").trim().toLowerCase();
  if (key === "bulkepin") return bulkEpinAdapter;
  return null;
}

interface OrderRowForRouting {
  id: string;
  order_number: string;
  user_id: string;
  product_id: string;
  package_id: string;
  quantity: number;
  product_name_ar: string;
  product_name_en: string;
  package_label_ar: string;
  package_label_en: string;
  delivery_type: string;
  unit_price_usd: number | string;
  total_price_usd: number | string;
  target_inputs: Record<string, string> | null;
  status: OrderStatus;
  supplier_provider: string | null;
  supplier_order_id: string | null;
  supplier_status: string | null;
  telegram_chat_id: string | null;
  telegram_thread_id: number | null;
  telegram_message_id: number | null;
}

interface PackageRowForRouting {
  id: string;
  fulfillment_mode: "vault" | "supplier_api" | "manual";
  supplier_provider: string | null;
  supplier_product_id: string | null;
  supplier_meta: unknown;
  max_supplier_cost_usd: number | string | null;
  auto_fallback_to_manual: boolean;
}

async function saveTelegramRefOnOrder(
  orderId: string,
  ref: TelegramMessageRef | null
) {
  if (!ref) return;
  try {
    const admin = createAdminClient();
    await admin
      .from("orders")
      .update({
        telegram_chat_id: ref.chatId,
        telegram_thread_id: ref.threadId,
        telegram_message_id: ref.messageId,
      })
      .eq("id", orderId);
  } catch (err) {
    console.error("Failed persisting Telegram ref on order:", err);
  }
}

async function syncOrderTelegramCard(params: {
  order: OrderRowForRouting;
  userEmail: string;
  status: OrderStatus;
  supplierName?: string;
  headerOverride?: string;
  deliveryNote?: string;
  rejectionReason?: string;
  source?: "WEB" | "RESELLER_API";
}) {
  const { order } = params;
  const hasExisting = Boolean(order.telegram_chat_id && order.telegram_message_id);

  if (hasExisting) {
    await updateOrderOpsMessage({
      status: params.status,
      deliveryType: order.delivery_type,
      orderNumber: order.order_number,
      userEmail: params.userEmail,
      productName: order.product_name_ar,
      packageLabel: order.package_label_ar,
      totalUsd: Number(order.total_price_usd),
      targetInputs: order.target_inputs || {},
      source: params.source,
      supplierName: params.supplierName,
      headerOverride: params.headerOverride,
      deliveryNote: params.deliveryNote,
      rejectionReason: params.rejectionReason,
      existingRef: {
        chatId: order.telegram_chat_id,
        threadId: order.telegram_thread_id,
        messageId: order.telegram_message_id,
      },
    });
    return;
  }

  const ref = await notifyAdminNewOrder({
    orderNumber: order.order_number,
    userEmail: params.userEmail,
    productName: order.product_name_ar,
    packageLabel: order.package_label_ar,
    totalUsd: Number(order.total_price_usd),
    deliveryType: order.delivery_type,
    status: params.status,
    targetInputs: order.target_inputs || {},
    source: params.source,
    supplierName: params.supplierName,
    headerOverride: params.headerOverride,
    deliveryNote: params.deliveryNote,
    rejectionReason: params.rejectionReason,
  });
  await saveTelegramRefOnOrder(order.id, ref);
}

async function callFinalizeRpc(params: {
  orderId: string;
  action: "completed" | "processing" | "fallback_manual" | "rejected";
  supplierProvider?: string | null;
  supplierOrderId?: string | null;
  supplierStatus?: string | null;
  supplierCostUsd?: number | null;
  supplierResponse?: unknown;
  deliveredCodes?: string[] | null;
  deliveryNote?: string;
  rejectionReason?: string;
}): Promise<{ ok: boolean; alreadyFinalized: boolean }> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("system_finalize_supplier_order", {
    p_order_id: params.orderId,
    p_action: params.action,
    p_supplier_provider: params.supplierProvider ?? null,
    p_supplier_order_id: params.supplierOrderId ?? null,
    p_supplier_status: params.supplierStatus ?? null,
    p_supplier_cost_usd:
      params.supplierCostUsd !== undefined && params.supplierCostUsd !== null
        ? Number(params.supplierCostUsd)
        : null,
    p_supplier_response: params.supplierResponse ?? null,
    p_delivered_codes:
      params.deliveredCodes && params.deliveredCodes.length > 0
        ? params.deliveredCodes
        : null,
    p_delivery_note: params.deliveryNote ?? "",
    p_rejection_reason: params.rejectionReason ?? "",
  });

  if (error) {
    console.error("system_finalize_supplier_order RPC failed:", error);
    return { ok: false, alreadyFinalized: false };
  }

  return {
    ok: true,
    alreadyFinalized: Boolean(
      data && typeof data === "object" && (data as { already_finalized?: boolean }).already_finalized
    ),
  };
}

async function handleFailureOrFallback(params: {
  order: OrderRowForRouting;
  userEmail: string;
  adapterName: string;
  providerId: string;
  autoFallbackToManual: boolean;
  supplierOrderId?: string | null;
  supplierStatus: string;
  supplierResponse?: unknown;
  reason: string;
  source?: "WEB" | "RESELLER_API";
}): Promise<OrderStatus> {
  if (params.autoFallbackToManual) {
    const rpc = await callFinalizeRpc({
      orderId: params.order.id,
      action: "fallback_manual",
      supplierProvider: params.providerId,
      supplierOrderId: params.supplierOrderId,
      supplierStatus: params.supplierStatus,
      supplierResponse: params.supplierResponse,
      deliveryNote: `تم التحويل للتنفيذ اليدوي (${params.reason})`,
    });

    if (!rpc.alreadyFinalized) {
      await syncOrderTelegramCard({
        order: params.order,
        userEmail: params.userEmail,
        status: "pending",
        headerOverride: `🟠 <b>طلب شحن — محوّل للتنفيذ اليدوي (${params.adapterName})</b>`,
        deliveryNote: params.reason,
        source: params.source,
      });
    }
    return "pending";
  }

  const rpc = await callFinalizeRpc({
    orderId: params.order.id,
    action: "rejected",
    supplierProvider: params.providerId,
    supplierOrderId: params.supplierOrderId,
    supplierStatus: params.supplierStatus,
    supplierResponse: params.supplierResponse,
    rejectionReason: params.reason,
  });

  if (!rpc.alreadyFinalized) {
    await syncOrderTelegramCard({
      order: params.order,
      userEmail: params.userEmail,
      status: "rejected",
      supplierName: params.adapterName,
      rejectionReason: params.reason,
      source: params.source,
    });
  }
  return "rejected";
}

export async function fulfillOrderViaSupplier(
  orderId: string,
  options?: { source?: "WEB" | "RESELLER_API" }
): Promise<{
  handled: boolean;
  status: OrderStatus;
  codes?: string[];
  reason?: string;
}> {
  const admin = createAdminClient();
  const { data: orderData } = await admin
    .from("orders")
    .select(
      "id, order_number, user_id, product_id, package_id, quantity, product_name_ar, product_name_en, package_label_ar, package_label_en, delivery_type, unit_price_usd, total_price_usd, target_inputs, status, supplier_provider, supplier_order_id, supplier_status, telegram_chat_id, telegram_thread_id, telegram_message_id"
    )
    .eq("id", orderId)
    .maybeSingle();

  if (!orderData) {
    return { handled: false, status: "pending", reason: "order_not_found" };
  }

  const order = orderData as OrderRowForRouting;

  const [{ data: pkgData }, { data: profileData }] = await Promise.all([
    admin
      .from("product_packages")
      .select(
        "id, fulfillment_mode, supplier_provider, supplier_product_id, supplier_meta, max_supplier_cost_usd, auto_fallback_to_manual"
      )
      .eq("id", order.package_id)
      .maybeSingle(),
    admin
      .from("profiles")
      .select("email")
      .eq("id", order.user_id)
      .maybeSingle(),
  ]);

  const pkg = pkgData as PackageRowForRouting | null;
  const userEmail = String(profileData?.email || "customer@adren.store");

  if (!pkg || pkg.fulfillment_mode !== "supplier_api") {
    return { handled: false, status: order.status, reason: "not_supplier_api" };
  }

  if (order.status === "completed" || order.status === "rejected") {
    return { handled: true, status: order.status, reason: "already_finalized" };
  }

  if (order.supplier_order_id) {
    const syncRes = await syncSupplierOrderStatus(order.id, options);
    return {
      handled: true,
      status: syncRes.status,
      codes: syncRes.codes,
      reason: "synced_existing",
    };
  }

  const providerId = (pkg.supplier_provider || order.supplier_provider || "bulkepin").trim();
  const adapter = getSupplierAdapter(providerId);
  const autoFallback = pkg.auto_fallback_to_manual !== false;

  if (!adapter || !adapter.isConfigured()) {
    const reason = !adapter
      ? `مزود الخدمة غير مدعوم (${providerId})`
      : `مفتاح الربط BULKEPIN_API_KEY غير مضبوط على السيرفر`;

    await notifyAdminSupplierAlert({
      title: "تعذر تنفيذ طلب مورد API",
      supplierName: adapter?.displayName || providerId,
      orderNumber: order.order_number,
      productSummary: `${order.product_name_ar} — ${order.package_label_ar}`,
      reason,
      actionTaken: autoFallback
        ? "تحويل للتنفيذ اليدوي"
        : "استرداد تلقائي 100% لمحفظة العميل",
      severity: "critical",
    });

    const finalStatus = await handleFailureOrFallback({
      order,
      userEmail,
      adapterName: adapter?.displayName || providerId,
      providerId,
      autoFallbackToManual: autoFallback,
      supplierStatus: "provider_unconfigured",
      reason,
      source: options?.source,
    });
    return { handled: true, status: finalStatus, reason };
  }

  const meta = normalizeBulkEpinMeta(pkg.supplier_product_id, pkg.supplier_meta);
  const built = buildBulkEpinOrderParams({
    meta,
    targetInputs: order.target_inputs || {},
  });

  if (!built.ok) {
    await notifyAdminSupplierAlert({
      title: "بيانات أو ربط باقة المورد غير مكتمل",
      supplierName: adapter.displayName,
      orderNumber: order.order_number,
      productSummary: `${order.product_name_ar} — ${order.package_label_ar}`,
      reason: built.error,
      actionTaken: autoFallback
        ? "تحويل للتنفيذ اليدوي"
        : "استرداد تلقائي 100% لمحفظة العميل",
      severity: "warning",
    });

    const finalStatus = await handleFailureOrFallback({
      order,
      userEmail,
      adapterName: adapter.displayName,
      providerId,
      autoFallbackToManual: autoFallback,
      supplierStatus: "invalid_mapping",
      reason: built.error,
      source: options?.source,
    });
    return { handled: true, status: finalStatus, reason: built.error };
  }

  const supportsMultiQty =
    built.kind === "giftcards" || built.kind === "gamekeys";
  if ((!supportsMultiQty && order.quantity > 1) || order.quantity > 10) {
    const qtyMsg = `الكمية (${order.quantity}) تتجاوز حد الطلب الواحد المسموح في Bulk Epin لنوع ${built.kind}`;
    await notifyAdminSupplierAlert({
      title: "تجاوز حد كمية الطلب التلقائي",
      supplierName: adapter.displayName,
      orderNumber: order.order_number,
      productSummary: `${order.product_name_ar} — ${order.package_label_ar}`,
      reason: qtyMsg,
      actionTaken: autoFallback
        ? "تحويل للتنفيذ اليدوي"
        : "استرداد تلقائي 100% لمحفظة العميل",
      severity: "warning",
    });

    const finalStatus = await handleFailureOrFallback({
      order,
      userEmail,
      adapterName: adapter.displayName,
      providerId,
      autoFallbackToManual: autoFallback,
      supplierStatus: "quantity_limit_exceeded",
      reason: qtyMsg,
      source: options?.source,
    });
    return { handled: true, status: finalStatus, reason: qtyMsg };
  }

  // 1. Live Quote + Strict Margin Guard BEFORE ordering
  const quote = await adapter.getQuote({
    kind: built.kind,
    productKey: built.productKey,
    quantity: order.quantity,
    params: built.orderParams,
  });

  if (!quote.ok || quote.totalUsd === undefined) {
    const isLowBal =
      quote.errorCode === "insufficient_balance" ||
      quote.httpStatus === 402;
    const reason = isLowBal
      ? "رصيد محفظة Bulk Epin غير كافٍ"
      : `فشل تسعير المورد: ${quote.errorMessage || quote.errorCode || "error"}`;

    await notifyAdminSupplierAlert({
      title: isLowBal ? "رصيد المورد غير كافٍ!" : "فشل جلب التسعير المباشر من المورد",
      supplierName: adapter.displayName,
      orderNumber: order.order_number,
      productSummary: `${order.product_name_ar} — ${order.package_label_ar}`,
      reason,
      actionTaken: autoFallback
        ? "تحويل للتنفيذ اليدوي"
        : "استرداد تلقائي 100% لمحفظة العميل",
      severity: "critical",
    });

    const finalStatus = await handleFailureOrFallback({
      order,
      userEmail,
      adapterName: adapter.displayName,
      providerId,
      autoFallbackToManual: autoFallback,
      supplierStatus: quote.errorCode || "quote_failed",
      supplierResponse: quote.raw,
      reason,
      source: options?.source,
    });
    return { handled: true, status: finalStatus, reason };
  }

  const sellingTotalUsd = Number(order.total_price_usd);
  const defaultMaxCap = Number((sellingTotalUsd * 0.98).toFixed(4));
  const pkgCapRaw =
    pkg.max_supplier_cost_usd !== null && pkg.max_supplier_cost_usd !== undefined
      ? Number(pkg.max_supplier_cost_usd)
      : null;
  const allowedMaxCost =
    pkgCapRaw && pkgCapRaw > 0
      ? Math.min(Number((pkgCapRaw * order.quantity).toFixed(4)), sellingTotalUsd)
      : defaultMaxCap;

  const liveSupplierCost = Number(quote.totalUsd);
  if (liveSupplierCost >= allowedMaxCost) {
    await notifyAdminMarginGuardAlert({
      orderNumber: order.order_number,
      supplierName: adapter.displayName,
      productName: order.product_name_ar,
      packageLabel: order.package_label_ar,
      sellingUsd: sellingTotalUsd,
      liveSupplierUsd: liveSupplierCost,
      maxAllowedUsd: allowedMaxCost,
      actionTaken: autoFallback ? "fallback_manual" : "auto_refunded",
    });

    const guardReason = `إيقاف حماية الأرباح: تكلفة المورد ($${liveSupplierCost.toFixed(
      4
    )}) أعلى أو مساوية للحد المسموح ($${allowedMaxCost.toFixed(4)})`;

    const finalStatus = await handleFailureOrFallback({
      order,
      userEmail,
      adapterName: adapter.displayName,
      providerId,
      autoFallbackToManual: autoFallback,
      supplierStatus: "margin_guard_blocked",
      supplierResponse: quote.raw,
      reason: guardReason,
      source: options?.source,
    });
    return { handled: true, status: finalStatus, reason: guardReason };
  }

  if (quote.canPay === false) {
    const balReason = `رصيد محفظة ${adapter.displayName} ($${Number(
      quote.balanceUsd ?? 0
    ).toFixed(2)}) غير كافٍ لتغطية الطلب ($${liveSupplierCost.toFixed(2)})`;

    await notifyAdminSupplierAlert({
      title: "رصيد محفظة المورد غير كافٍ!",
      supplierName: adapter.displayName,
      orderNumber: order.order_number,
      productSummary: `${order.product_name_ar} — ${order.package_label_ar}`,
      reason: balReason,
      actionTaken: autoFallback
        ? "تحويل للتنفيذ اليدوي"
        : "استرداد تلقائي 100% لمحفظة العميل",
      severity: "critical",
    });

    const finalStatus = await handleFailureOrFallback({
      order,
      userEmail,
      adapterName: adapter.displayName,
      providerId,
      autoFallbackToManual: autoFallback,
      supplierStatus: "insufficient_supplier_balance",
      supplierResponse: quote.raw,
      reason: balReason,
      source: options?.source,
    });
    return { handled: true, status: finalStatus, reason: balReason };
  }

  // 2. Execute Idempotent Supplier Order
  const createRes = await adapter.createOrder({
    kind: built.kind,
    productKey: built.productKey,
    quantity: order.quantity,
    params: built.orderParams,
    title: `ADREN #${order.order_number}`,
    idempotencyKey: order.id,
  });

  if (!createRes.ok) {
    if (createRes.ambiguous) {
      // Ambiguous network/5xx: keep order in manual review to avoid double spend or false refund
      const ambReason = `انقطاع اتصال أثناء إرسال الطلب إلى ${adapter.displayName} (${createRes.errorMessage || "timeout"}) — يرجى التحقق في لوحة المورد`;
      await notifyAdminSupplierAlert({
        title: "انقطاع اتصال حرج مع المورد أثناء الشراء",
        supplierName: adapter.displayName,
        orderNumber: order.order_number,
        productSummary: `${order.product_name_ar} — ${order.package_label_ar}`,
        reason: ambReason,
        actionTaken: "تحويل المراجعة اليدوية لمنع الخصم أو الاسترداد المكرر",
        severity: "critical",
      });

      const rpc = await callFinalizeRpc({
        orderId: order.id,
        action: "fallback_manual",
        supplierProvider: providerId,
        supplierStatus: "ambiguous_timeout",
        supplierResponse: createRes.raw ?? { error: createRes.errorMessage },
        deliveryNote: ambReason,
      });

      if (!rpc.alreadyFinalized) {
        await syncOrderTelegramCard({
          order,
          userEmail,
          status: "pending",
          headerOverride: `🟠 <b>تنبيه تحقق يدوي — استجابة غير مؤكدة (${adapter.displayName})</b>`,
          deliveryNote: ambReason,
          source: options?.source,
        });
      }
      return { handled: true, status: "pending", reason: ambReason };
    }

    const isLowBal =
      createRes.errorCode === "insufficient_balance" ||
      createRes.httpStatus === 402;
    const reason = isLowBal
      ? `رصيد ${adapter.displayName} غير كافٍ`
      : `رفض المورد الطلب: ${createRes.errorMessage || createRes.errorCode || "error"}`;

    await notifyAdminSupplierAlert({
      title: isLowBal ? "رصيد محفظة المورد غير كافٍ!" : "فشل إنشاء طلب المورد",
      supplierName: adapter.displayName,
      orderNumber: order.order_number,
      productSummary: `${order.product_name_ar} — ${order.package_label_ar}`,
      reason,
      actionTaken: autoFallback
        ? "تحويل للتنفيذ اليدوي"
        : "استرداد تلقائي 100% لمحفظة العميل",
      severity: isLowBal ? "critical" : "warning",
    });

    const finalStatus = await handleFailureOrFallback({
      order,
      userEmail,
      adapterName: adapter.displayName,
      providerId,
      autoFallbackToManual: autoFallback,
      supplierStatus: createRes.errorCode || "create_failed",
      supplierResponse: createRes.raw,
      reason,
      source: options?.source,
    });
    return { handled: true, status: finalStatus, reason };
  }

  const finalCostUsd = createRes.totalUsd ?? liveSupplierCost;

  if (createRes.status === "completed") {
    const note =
      createRes.codes.length > 0
        ? `تم تسليم ${createRes.codes.length} كود تلقائياً عبر ${adapter.displayName}`
        : `تم الشحن تلقائياً عبر ${adapter.displayName}`;

    await callFinalizeRpc({
      orderId: order.id,
      action: "completed",
      supplierProvider: providerId,
      supplierOrderId: createRes.supplierOrderId || null,
      supplierStatus: "completed",
      supplierCostUsd: finalCostUsd,
      supplierResponse: createRes.raw,
      deliveredCodes: createRes.codes,
      deliveryNote: note,
    });

    await syncOrderTelegramCard({
      order,
      userEmail,
      status: "completed",
      supplierName: adapter.displayName,
      deliveryNote: note,
      source: options?.source,
    });

    return { handled: true, status: "completed", codes: createRes.codes };
  }

  if (
    createRes.status === "failed" ||
    createRes.status === "cancelled" ||
    createRes.status === "refunded"
  ) {
    const failReason =
      createRes.errorMessage || `حالة المورد: ${createRes.status}`;

    await notifyAdminSupplierAlert({
      title: "المورد ألغى/فشل تنفيذ الطلب",
      supplierName: adapter.displayName,
      orderNumber: order.order_number,
      productSummary: `${order.product_name_ar} — ${order.package_label_ar}`,
      reason: failReason,
      actionTaken: autoFallback
        ? "تحويل للتنفيذ اليدوي"
        : "استرداد تلقائي 100% لمحفظة العميل",
      severity: "warning",
    });

    const finalStatus = await handleFailureOrFallback({
      order,
      userEmail,
      adapterName: adapter.displayName,
      providerId,
      autoFallbackToManual: autoFallback,
      supplierOrderId: createRes.supplierOrderId || null,
      supplierStatus: createRes.status,
      supplierResponse: createRes.raw,
      reason: failReason,
      source: options?.source,
    });
    return { handled: true, status: finalStatus, reason: failReason };
  }

  // Pending / Processing asynchronously at supplier
  await callFinalizeRpc({
    orderId: order.id,
    action: "processing",
    supplierProvider: providerId,
    supplierOrderId: createRes.supplierOrderId || null,
    supplierStatus: createRes.status || "processing",
    supplierCostUsd: finalCostUsd,
    supplierResponse: createRes.raw,
  });

  await syncOrderTelegramCard({
    order,
    userEmail,
    status: "processing",
    supplierName: adapter.displayName,
    deliveryNote: createRes.supplierOrderId
      ? `رقم طلب المورد: ${createRes.supplierOrderId}`
      : undefined,
    source: options?.source,
  });

  return { handled: true, status: "processing" };
}

export async function syncSupplierOrderStatus(
  orderId: string,
  options?: { source?: "WEB" | "RESELLER_API" }
): Promise<{
  ok: boolean;
  status: OrderStatus;
  supplierStatus?: string;
  codes?: string[];
  error?: string;
}> {
  const admin = createAdminClient();
  const { data: orderData } = await admin
    .from("orders")
    .select(
      "id, order_number, user_id, product_id, package_id, quantity, product_name_ar, product_name_en, package_label_ar, package_label_en, delivery_type, unit_price_usd, total_price_usd, target_inputs, status, supplier_provider, supplier_order_id, supplier_status, telegram_chat_id, telegram_thread_id, telegram_message_id"
    )
    .eq("id", orderId)
    .maybeSingle();

  if (!orderData) {
    return { ok: false, status: "pending", error: "Order not found" };
  }

  const order = orderData as OrderRowForRouting;
  if (!order.supplier_order_id || !order.supplier_provider) {
    return {
      ok: false,
      status: order.status,
      error: "Order does not have an external supplier order ID yet",
    };
  }

  const adapter = getSupplierAdapter(order.supplier_provider);
  if (!adapter) {
    return { ok: false, status: order.status, error: "Unsupported supplier provider" };
  }

  const [{ data: profileData }, { data: pkgData }] = await Promise.all([
    admin.from("profiles").select("email").eq("id", order.user_id).maybeSingle(),
    admin
      .from("product_packages")
      .select("auto_fallback_to_manual")
      .eq("id", order.package_id)
      .maybeSingle(),
  ]);

  const userEmail = String(profileData?.email || "customer@adren.store");
  const autoFallback = pkgData?.auto_fallback_to_manual === true;

  // Always pull authoritative live status directly from supplier
  const statusRes = await adapter.getOrderStatus(order.supplier_order_id);
  if (!statusRes.ok || !statusRes.status) {
    return {
      ok: false,
      status: order.status,
      error: statusRes.errorMessage || "Failed polling supplier order",
    };
  }

  if (order.status === "completed" || order.status === "rejected") {
    return {
      ok: true,
      status: order.status,
      supplierStatus: statusRes.status,
      codes: statusRes.codes,
    };
  }

  if (statusRes.status === "completed") {
    const note =
      statusRes.codes.length > 0
        ? `تم تسليم ${statusRes.codes.length} كود تلقائياً عبر ${adapter.displayName}`
        : `تم الشحن تلقائياً عبر ${adapter.displayName}`;

    await callFinalizeRpc({
      orderId: order.id,
      action: "completed",
      supplierProvider: order.supplier_provider,
      supplierOrderId: order.supplier_order_id,
      supplierStatus: "completed",
      supplierCostUsd: statusRes.totalUsd ?? null,
      supplierResponse: statusRes.raw,
      deliveredCodes: statusRes.codes,
      deliveryNote: note,
    });

    await syncOrderTelegramCard({
      order,
      userEmail,
      status: "completed",
      supplierName: adapter.displayName,
      deliveryNote: note,
      source: options?.source,
    });

    return {
      ok: true,
      status: "completed",
      supplierStatus: "completed",
      codes: statusRes.codes,
    };
  }

  if (
    statusRes.status === "failed" ||
    statusRes.status === "cancelled" ||
    statusRes.status === "refunded"
  ) {
    const reason =
      statusRes.errorMessage ||
      `فشل/إلغاء الطلب لدى ${adapter.displayName} (${statusRes.status})`;

    await notifyAdminSupplierAlert({
      title: "المورد أنهى الطلب بالفشل/الإلغاء",
      supplierName: adapter.displayName,
      orderNumber: order.order_number,
      productSummary: `${order.product_name_ar} — ${order.package_label_ar}`,
      reason,
      actionTaken: autoFallback
        ? "تحويل للتنفيذ اليدوي"
        : "استرداد تلقائي 100% لمحفظة العميل",
      severity: "warning",
    });

    const finalStatus = await handleFailureOrFallback({
      order,
      userEmail,
      adapterName: adapter.displayName,
      providerId: order.supplier_provider,
      autoFallbackToManual: autoFallback,
      supplierOrderId: order.supplier_order_id,
      supplierStatus: statusRes.status,
      supplierResponse: statusRes.raw,
      reason,
      source: options?.source,
    });

    return {
      ok: true,
      status: finalStatus,
      supplierStatus: statusRes.status,
    };
  }

  // Still pending or processing
  await callFinalizeRpc({
    orderId: order.id,
    action: "processing",
    supplierProvider: order.supplier_provider,
    supplierOrderId: order.supplier_order_id,
    supplierStatus: statusRes.status,
    supplierCostUsd: statusRes.totalUsd ?? null,
    supplierResponse: statusRes.raw,
  });

  return {
    ok: true,
    status: "processing",
    supplierStatus: statusRes.status,
  };
}

export async function syncBulkEpinStatusByExternalId(
  supplierOrderId: string
): Promise<{ ok: boolean; found: boolean; status?: OrderStatus; error?: string }> {
  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("id")
    .eq("supplier_provider", "bulkepin")
    .eq("supplier_order_id", supplierOrderId.trim())
    .maybeSingle();

  if (!order?.id) {
    return { ok: true, found: false };
  }

  const res = await syncSupplierOrderStatus(order.id);
  return {
    ok: res.ok,
    found: true,
    status: res.status,
    error: res.error,
  };
}
