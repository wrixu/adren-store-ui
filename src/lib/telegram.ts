if (typeof window !== "undefined") {
  throw new Error("telegram.ts must only run on the server");
}

export type TelegramTopicKey = "deposits" | "orders" | "tickets" | "alerts";

export interface TelegramMessageRef {
  chatId: string;
  threadId: number | null;
  messageId: number;
}

const ADMIN_BASE_URL = "https://adren-store-ui.vercel.app/admin";
const TELEGRAM_TIMEOUT_MS = 5000;

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatOpsTimestamp(isoOrNow?: string | null): string {
  const dt = isoOrNow ? new Date(isoOrNow) : new Date();
  try {
    return dt.toLocaleString("en-GB", {
      timeZone: "Asia/Damascus",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    return dt.toISOString().slice(0, 16).replace("T", " ");
  }
}

function resolveOpsDestination(topic: TelegramTopicKey): {
  chatId: string;
  threadId: number | null;
} | null {
  const opsChat = (process.env.TELEGRAM_OPS_CHAT_ID || "").trim();
  const fallbackChat = (process.env.TELEGRAM_ADMIN_CHAT_ID || "").trim();

  if (opsChat) {
    const rawTopic =
      topic === "deposits"
        ? process.env.TELEGRAM_TOPIC_DEPOSITS
        : topic === "orders"
        ? process.env.TELEGRAM_TOPIC_ORDERS
        : topic === "tickets"
        ? process.env.TELEGRAM_TOPIC_TICKETS
        : process.env.TELEGRAM_TOPIC_ALERTS;

    const parsedThread = Number((rawTopic || "").trim());
    return {
      chatId: opsChat,
      threadId:
        Number.isInteger(parsedThread) && parsedThread > 0
          ? parsedThread
          : null,
    };
  }

  if (fallbackChat) {
    return { chatId: fallbackChat, threadId: null };
  }

  return null;
}

function buildAdminDeepLinkMarkup(tab: "finance" | "orders" | "users" | "vault") {
  return {
    inline_keyboard: [
      [
        {
          text: "فتح في لوحة التحكم ↗️",
          url: `${ADMIN_BASE_URL}?tab=${tab}`,
        },
      ],
    ],
  };
}

async function callTelegramBotApi(
  method: "sendMessage" | "editMessageText",
  payload: Record<string, unknown>
): Promise<{
  ok: boolean;
  messageId?: number;
  description?: string;
}> {
  const token = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  if (!token) return { ok: false, description: "Missing TELEGRAM_BOT_TOKEN" };

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
    });

    const json = (await res.json().catch(() => null)) as {
      ok?: boolean;
      result?: { message_id?: number };
      description?: string;
    } | null;

    if (!res.ok || !json?.ok) {
      const desc = json?.description || `HTTP ${res.status}`;
      if (desc.toLowerCase().includes("message is not modified")) {
        return { ok: true };
      }
      console.error(`Telegram ${method} failed:`, desc);
      return { ok: false, description: desc };
    }

    return {
      ok: true,
      messageId: json.result?.message_id,
    };
  } catch (err) {
    console.error(`Telegram ${method} exception:`, err);
    return { ok: false, description: (err as Error)?.message || "Timeout" };
  }
}

export async function sendTelegramOpsMessage(params: {
  topic: TelegramTopicKey;
  html: string;
  adminTab: "finance" | "orders" | "users" | "vault";
  replyToMessageId?: number | null;
}): Promise<TelegramMessageRef | null> {
  const dest = resolveOpsDestination(params.topic);
  if (!dest) return null;

  const payload: Record<string, unknown> = {
    chat_id: dest.chatId,
    text: params.html,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    reply_markup: buildAdminDeepLinkMarkup(params.adminTab),
  };

  if (dest.threadId) {
    payload.message_thread_id = dest.threadId;
  }
  if (params.replyToMessageId) {
    payload.reply_to_message_id = params.replyToMessageId;
  }

  const res = await callTelegramBotApi("sendMessage", payload);
  if (!res.ok || !res.messageId) return null;

  return {
    chatId: dest.chatId,
    threadId: dest.threadId,
    messageId: res.messageId,
  };
}

export async function editTelegramMessage(params: {
  topic: TelegramTopicKey;
  existingRef?: {
    chatId?: string | null;
    threadId?: number | null;
    messageId?: number | null;
  };
  html: string;
  adminTab: "finance" | "orders" | "users" | "vault";
}): Promise<TelegramMessageRef | null> {
  const chatId = params.existingRef?.chatId;
  const messageId = params.existingRef?.messageId;

  if (chatId && messageId) {
    const editRes = await callTelegramBotApi("editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      text: params.html,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      reply_markup: buildAdminDeepLinkMarkup(params.adminTab),
    });

    if (editRes.ok) {
      return {
        chatId,
        threadId: params.existingRef?.threadId ?? null,
        messageId,
      };
    }
  }

  // Fallback for legacy rows without message tracking or deleted Telegram cards
  return sendTelegramOpsMessage({
    topic: params.topic,
    html: params.html,
    adminTab: params.adminTab,
  });
}

// ----------------------------------------------------------------------------
// DEPOSITS TOPIC CARDS (Topic 5)
// ----------------------------------------------------------------------------

function buildDepositCardHtml(params: {
  status: "pending" | "approved" | "rejected";
  depositCode: string;
  userEmail: string;
  method: string;
  amountUsd: number;
  netCreditUsd: number;
  transactionRef: string;
  userNote?: string;
  adminEmail?: string;
  rejectionReason?: string;
  adminNote?: string;
  timestamp?: string | null;
}) {
  const header =
    params.status === "approved"
      ? `✅ <b>تم اعتماد الإيداع (+$${params.netCreditUsd.toFixed(2)})</b>`
      : params.status === "rejected"
      ? `❌ <b>تم رفض الإيداع</b>`
      : `🟡 <b>إيداع جديد — قيد المراجعة</b>`;

  const lines = [
    header,
    ``,
    `<b>المرجع:</b> <code>#${escapeHtml(params.depositCode)}</code>`,
    `<b>العميل:</b> ${escapeHtml(params.userEmail)}`,
    `<b>الوسيلة:</b> ${escapeHtml(params.method.toUpperCase())}`,
    `<b>المبلغ المرسل:</b> <code>$${params.amountUsd.toFixed(2)}</code> | <b>الصافي:</b> <code>$${params.netCreditUsd.toFixed(2)}</code>`,
    `<b>رقم العملية:</b> <code>${escapeHtml(params.transactionRef)}</code>`,
  ];

  if (params.userNote?.trim()) {
    lines.push(`<b>ملاحظة العميل:</b> ${escapeHtml(params.userNote.trim())}`);
  }
  if (params.status === "rejected" && params.rejectionReason?.trim()) {
    lines.push(`<b>السبب:</b> ${escapeHtml(params.rejectionReason.trim())}`);
  }
  if (params.status === "approved" && params.adminNote?.trim()) {
    lines.push(`<b>ملاحظة الإدارة:</b> ${escapeHtml(params.adminNote.trim())}`);
  }
  if (params.status !== "pending" && params.adminEmail) {
    lines.push(`<b>بواسطة:</b> ${escapeHtml(params.adminEmail)}`);
  }
  lines.push(`<b>الوقت:</b> <code>${escapeHtml(formatOpsTimestamp(params.timestamp))}</code>`);

  return lines.join("\n");
}

export async function notifyAdminNewDeposit(params: {
  depositCode: string;
  userEmail: string;
  method: string;
  amountUsd: number;
  netCreditUsd: number;
  transactionRef: string;
  userNote?: string;
}): Promise<TelegramMessageRef | null> {
  return sendTelegramOpsMessage({
    topic: "deposits",
    adminTab: "finance",
    html: buildDepositCardHtml({
      status: "pending",
      ...params,
    }),
  });
}

export async function notifyAdminAutoDeposit(params: {
  depositCode: string;
  userEmail: string;
  method: string;
  methodLabel?: string;
  amountUsd: number;
  netCreditUsd: number;
  transactionRef: string;
  verificationLabel?: string;
}): Promise<TelegramMessageRef | null> {
  const headline =
    params.method === "oxapay"
      ? `⚡ <b>إيداع تلقائي عبر OxaPay (+$${params.netCreditUsd.toFixed(2)})</b>`
      : `⚡ <b>إيداع تلقائي معتمد (+$${params.netCreditUsd.toFixed(2)})</b>`;

  const lines = [
    headline,
    ``,
    `<b>المرجع:</b> <code>#${escapeHtml(params.depositCode)}</code>`,
    `<b>العميل:</b> ${escapeHtml(params.userEmail)}`,
    `<b>الوسيلة:</b> ${escapeHtml(params.methodLabel || params.method.toUpperCase())}`,
    `<b>المبلغ المؤكد:</b> <code>$${params.amountUsd.toFixed(2)}</code> | <b>الصافي:</b> <code>$${params.netCreditUsd.toFixed(2)}</code>`,
    `<b>رقم العملية:</b> <code>${escapeHtml(params.transactionRef)}</code>`,
    `<b>التحقق:</b> ${escapeHtml(params.verificationLabel || "تلقائي 24/7")}`,
    `<b>الوقت:</b> <code>${escapeHtml(formatOpsTimestamp())}</code>`,
  ];

  return sendTelegramOpsMessage({
    topic: "deposits",
    adminTab: "finance",
    html: lines.join("\n"),
  });
}

export async function updateDepositOpsMessage(params: {
  status: "approved" | "rejected";
  depositCode: string;
  userEmail: string;
  method: string;
  amountUsd: number;
  netCreditUsd: number;
  transactionRef: string;
  userNote?: string;
  adminEmail: string;
  rejectionReason?: string;
  adminNote?: string;
  existingRef?: {
    chatId?: string | null;
    threadId?: number | null;
    messageId?: number | null;
  };
}): Promise<TelegramMessageRef | null> {
  return editTelegramMessage({
    topic: "deposits",
    adminTab: "finance",
    existingRef: params.existingRef,
    html: buildDepositCardHtml({
      ...params,
      timestamp: new Date().toISOString(),
    }),
  });
}

// ----------------------------------------------------------------------------
// ORDERS TOPIC CARDS (Topic 9)
// ----------------------------------------------------------------------------

function buildOrderCardHtml(params: {
  status: "pending" | "processing" | "completed" | "rejected";
  deliveryType: string;
  orderNumber: string;
  userEmail: string;
  productName: string;
  packageLabel: string;
  totalUsd: number;
  targetInputs?: Record<string, string>;
  source?: "WEB" | "RESELLER_API";
  fulfillmentMode?: string;
  supplierName?: string;
  headerOverride?: string;
  adminEmail?: string;
  deliveryNote?: string;
  rejectionReason?: string;
  timestamp?: string | null;
}) {
  let header = `🟠 <b>طلب شحن جديد — بانتظار التنفيذ</b>`;
  if (params.headerOverride) {
    header = params.headerOverride;
  } else if (params.status === "completed" && params.supplierName) {
    header = `⚡ <b>تم التسليم تلقائياً عبر ${escapeHtml(params.supplierName)}</b>`;
  } else if (params.status === "completed" && params.deliveryType === "digital_code") {
    header = `⚡ <b>طلب بطاقة — تم التسليم آلياً</b>`;
  } else if (params.status === "processing" && params.supplierName) {
    header = `🔵 <b>قيد التنفيذ الآلي (${escapeHtml(params.supplierName)})</b>`;
  } else if (params.status === "processing") {
    header = `🔵 <b>قيد التنفيذ</b>`;
  } else if (params.status === "completed") {
    header = `✅ <b>تم التنفيذ بنجاح</b>`;
  } else if (params.status === "rejected" && params.supplierName) {
    header = `❌ <b>فشل التنفيذ الآلي — تم الاسترداد 100%</b>`;
  } else if (params.status === "rejected") {
    header = `❌ <b>مرفوض (تم الاسترداد 100%)</b>`;
  }

  const lines = [
    header,
    ``,
    `<b>رقم الطلب:</b> <code>#${escapeHtml(params.orderNumber)}</code>${
      params.source === "RESELLER_API" ? " · <b>Reseller API</b>" : ""
    }`,
    `<b>العميل:</b> ${escapeHtml(params.userEmail)}`,
    `<b>المنتج:</b> ${escapeHtml(params.productName)} — ${escapeHtml(params.packageLabel)}`,
    `<b>القيمة:</b> <code>$${params.totalUsd.toFixed(2)}</code>`,
  ];

  if (params.supplierName) {
    lines.push(`<b>المزود:</b> ${escapeHtml(params.supplierName)}`);
  }

  const targetLines = Object.entries(params.targetInputs || {})
    .filter(([, v]) => Boolean(String(v ?? "").trim()))
    .map(
      ([k, v]) =>
        `• <b>${escapeHtml(k)}:</b> <code>${escapeHtml(String(v).trim())}</code>`
    );

  if (targetLines.length > 0) {
    lines.push(`<b>بيانات الشحن:</b>\n${targetLines.join("\n")}`);
  }
  if (params.deliveryNote?.trim()) {
    lines.push(`<b>ملاحظة التسليم:</b> ${escapeHtml(params.deliveryNote.trim())}`);
  }
  if (params.status === "rejected" && params.rejectionReason?.trim()) {
    lines.push(`<b>السبب:</b> ${escapeHtml(params.rejectionReason.trim())}`);
  }
  if (
    (params.status === "processing" ||
      (params.status === "completed" && params.deliveryType !== "digital_code") ||
      params.status === "rejected") &&
    params.adminEmail
  ) {
    lines.push(`<b>بواسطة:</b> ${escapeHtml(params.adminEmail)}`);
  }
  lines.push(`<b>الوقت:</b> <code>${escapeHtml(formatOpsTimestamp(params.timestamp))}</code>`);

  return lines.join("\n");
}

export async function notifyAdminNewOrder(params: {
  orderNumber: string;
  userEmail: string;
  productName: string;
  packageLabel: string;
  totalUsd: number;
  deliveryType: string;
  status: "pending" | "processing" | "completed" | "rejected";
  targetInputs?: Record<string, string>;
  source?: "WEB" | "RESELLER_API";
  fulfillmentMode?: string;
  supplierName?: string;
  headerOverride?: string;
  deliveryNote?: string;
  rejectionReason?: string;
}): Promise<TelegramMessageRef | null> {
  return sendTelegramOpsMessage({
    topic: "orders",
    adminTab: "orders",
    html: buildOrderCardHtml(params),
  });
}

export async function updateOrderOpsMessage(params: {
  status: "pending" | "processing" | "completed" | "rejected";
  deliveryType: string;
  orderNumber: string;
  userEmail: string;
  productName: string;
  packageLabel: string;
  totalUsd: number;
  targetInputs?: Record<string, string>;
  source?: "WEB" | "RESELLER_API";
  fulfillmentMode?: string;
  supplierName?: string;
  headerOverride?: string;
  adminEmail?: string;
  deliveryNote?: string;
  rejectionReason?: string;
  existingRef?: {
    chatId?: string | null;
    threadId?: number | null;
    messageId?: number | null;
  };
}): Promise<TelegramMessageRef | null> {
  return editTelegramMessage({
    topic: "orders",
    adminTab: "orders",
    existingRef: params.existingRef,
    html: buildOrderCardHtml({
      ...params,
      timestamp: new Date().toISOString(),
    }),
  });
}

// ----------------------------------------------------------------------------
// TICKETS TOPIC CARDS (Topic 3)
// ----------------------------------------------------------------------------

function buildTicketCardHtml(params: {
  state: "new" | "admin_replied" | "customer_replied" | "closed";
  ticketCode: string;
  userEmail: string;
  category: string;
  subject: string;
  messagePreview?: string;
  adminEmail?: string;
  timestamp?: string | null;
}) {
  const header =
    params.state === "admin_replied"
      ? `🔵 <b>تم الرد — بانتظار العميل</b>`
      : params.state === "customer_replied"
      ? `🟠 <b>رد جديد من العميل — بانتظار الإدارة</b>`
      : params.state === "closed"
      ? `🔒 <b>مغلقة</b>`
      : `🔴 <b>تذكرة جديدة — مفتوحة</b>`;

  const lines = [
    header,
    ``,
    `<b>التذكرة:</b> <code>#${escapeHtml(params.ticketCode)}</code>`,
    `<b>العميل:</b> ${escapeHtml(params.userEmail)}`,
    `<b>القسم:</b> ${escapeHtml(params.category)}`,
    `<b>العنوان:</b> ${escapeHtml(params.subject)}`,
  ];

  if (params.messagePreview?.trim()) {
    const clean = params.messagePreview.trim();
    const preview = clean.length > 260 ? `${clean.slice(0, 260)}...` : clean;
    lines.push(`<b>آخر رسالة:</b>\n${escapeHtml(preview)}`);
  }

  if (
    (params.state === "admin_replied" || params.state === "closed") &&
    params.adminEmail
  ) {
    lines.push(`<b>بواسطة:</b> ${escapeHtml(params.adminEmail)}`);
  }
  lines.push(`<b>الوقت:</b> <code>${escapeHtml(formatOpsTimestamp(params.timestamp))}</code>`);

  return lines.join("\n");
}

export async function notifyAdminNewTicket(params: {
  ticketCode: string;
  userEmail: string;
  category: string;
  subject: string;
  message: string;
}): Promise<TelegramMessageRef | null> {
  return sendTelegramOpsMessage({
    topic: "tickets",
    adminTab: "users",
    html: buildTicketCardHtml({
      state: "new",
      ticketCode: params.ticketCode,
      userEmail: params.userEmail,
      category: params.category,
      subject: params.subject,
      messagePreview: params.message,
    }),
  });
}

export async function notifyAdminCustomerTicketReply(params: {
  ticketCode: string;
  userEmail: string;
  category: string;
  subject: string;
  message: string;
  existingRef?: {
    chatId?: string | null;
    threadId?: number | null;
    messageId?: number | null;
  };
}): Promise<TelegramMessageRef | null> {
  const editedRef = await editTelegramMessage({
    topic: "tickets",
    adminTab: "users",
    existingRef: params.existingRef,
    html: buildTicketCardHtml({
      state: "customer_replied",
      ticketCode: params.ticketCode,
      userEmail: params.userEmail,
      category: params.category,
      subject: params.subject,
      messagePreview: params.message,
      timestamp: new Date().toISOString(),
    }),
  });

  // Since Telegram message edits are silent, send a concise push-notification reply linked to the original card
  const replyTargetId =
    params.existingRef?.messageId ?? editedRef?.messageId ?? null;
  if (replyTargetId) {
    const clean = params.message.trim();
    const preview = clean.length > 180 ? `${clean.slice(0, 180)}...` : clean;
    await sendTelegramOpsMessage({
      topic: "tickets",
      adminTab: "users",
      replyToMessageId: replyTargetId,
      html: `🟠 <b>تنبيه رد جديد من العميل على</b> <code>#${escapeHtml(
        params.ticketCode
      )}</code>\n${escapeHtml(preview)}`,
    });
  }

  return editedRef;
}

export async function updateTicketOpsMessage(params: {
  state: "admin_replied" | "closed";
  ticketCode: string;
  userEmail: string;
  category: string;
  subject: string;
  messagePreview?: string;
  adminEmail: string;
  existingRef?: {
    chatId?: string | null;
    threadId?: number | null;
    messageId?: number | null;
  };
}): Promise<TelegramMessageRef | null> {
  return editTelegramMessage({
    topic: "tickets",
    adminTab: "users",
    existingRef: params.existingRef,
    html: buildTicketCardHtml({
      ...params,
      timestamp: new Date().toISOString(),
    }),
  });
}

// ----------------------------------------------------------------------------
// ALERTS TOPIC CARDS (Topic 7)
// ----------------------------------------------------------------------------

export async function notifyAdminLowStock(params: {
  productName: string;
  packageLabel: string;
  remainingStock: number;
}): Promise<TelegramMessageRef | null> {
  const out = params.remainingStock <= 0;
  const html = [
    out
      ? `🔴 <b>نفاد المخزون بالكامل — ADREN STORE</b>`
      : `⚠️ <b>تنبيه انخفاض المخزون — ADREN STORE</b>`,
    ``,
    `<b>المنتج:</b> ${escapeHtml(params.productName)}`,
    `<b>الباقة:</b> ${escapeHtml(params.packageLabel)}`,
    `<b>الكمية المتبقية:</b> <code>${params.remainingStock}</code>`,
    `<b>الوقت:</b> <code>${escapeHtml(formatOpsTimestamp())}</code>`,
  ].join("\n");

  return sendTelegramOpsMessage({
    topic: "alerts",
    adminTab: "vault",
    html,
  });
}

export async function notifyAdminMarginGuardAlert(params: {
  orderNumber: string;
  supplierName: string;
  productName: string;
  packageLabel: string;
  sellingUsd: number;
  liveSupplierUsd: number;
  maxAllowedUsd: number;
  actionTaken: "fallback_manual" | "auto_refunded";
}): Promise<TelegramMessageRef | null> {
  const html = [
    `🚨 <b>تنبيه حماية الأرباح — تم إيقاف شراء تلقائي</b>`,
    ``,
    `<b>المورد:</b> ${escapeHtml(params.supplierName)}`,
    `<b>رقم الطلب:</b> <code>#${escapeHtml(params.orderNumber)}</code>`,
    `<b>المنتج:</b> ${escapeHtml(params.productName)} — ${escapeHtml(params.packageLabel)}`,
    `<b>سعر البيع في المتجر:</b> <code>$${params.sellingUsd.toFixed(4)}</code>`,
    `<b>سعر المورد الحي:</b> <code>$${params.liveSupplierUsd.toFixed(4)}</code>`,
    `<b>سقف التكلفة المسموح:</b> <code>$${params.maxAllowedUsd.toFixed(4)}</code>`,
    `<b>الإجراء التلقائي:</b> ${
      params.actionTaken === "fallback_manual"
        ? "تحويل الطلب للمراجعة والتنفيذ اليدوي"
        : "إلغاء الطلب واسترداد المبلغ 100% لمحفظة العميل"
    }`,
    `<b>الوقت:</b> <code>${escapeHtml(formatOpsTimestamp())}</code>`,
  ].join("\n");

  return sendTelegramOpsMessage({
    topic: "alerts",
    adminTab: "orders",
    html,
  });
}

export async function notifyAdminSupplierAlert(params: {
  title: string;
  supplierName: string;
  orderNumber?: string;
  productSummary?: string;
  reason: string;
  actionTaken?: string;
  severity?: "critical" | "warning";
}): Promise<TelegramMessageRef | null> {
  const icon = params.severity === "critical" ? "🚨" : "⚠️";
  const lines = [
    `${icon} <b>${escapeHtml(params.title)}</b>`,
    ``,
    `<b>المورد:</b> ${escapeHtml(params.supplierName)}`,
  ];
  if (params.orderNumber) {
    lines.push(`<b>رقم الطلب:</b> <code>#${escapeHtml(params.orderNumber)}</code>`);
  }
  if (params.productSummary) {
    lines.push(`<b>المنتج:</b> ${escapeHtml(params.productSummary)}`);
  }
  lines.push(`<b>التفاصيل:</b> ${escapeHtml(params.reason)}`);
  if (params.actionTaken) {
    lines.push(`<b>الإجراء:</b> ${escapeHtml(params.actionTaken)}`);
  }
  lines.push(`<b>الوقت:</b> <code>${escapeHtml(formatOpsTimestamp())}</code>`);

  return sendTelegramOpsMessage({
    topic: "alerts",
    adminTab: "orders",
    html: lines.join("\n"),
  });
}

export async function sendTelegramOpsTestAlert(): Promise<TelegramMessageRef | null> {
  const html = [
    `✅ <b>تفعيل غرفة عمليات أدرين — Telegram Ops Room</b>`,
    ``,
    `تم ربط البوت بنجاح مع منتدى الإدارة (Topics Routing) والتحديث المباشر للحالات.`,
    `<b>الأقسام المفعّلة:</b> الإيداعات (5) · الطلبات (9) · التذاكر (3) · التنبيهات (7)`,
    `<b>الوقت:</b> <code>${escapeHtml(formatOpsTimestamp())}</code>`,
  ].join("\n");

  return sendTelegramOpsMessage({
    topic: "alerts",
    adminTab: "vault",
    html,
  });
}
