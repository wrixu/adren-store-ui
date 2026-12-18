if (typeof window !== "undefined") {
  throw new Error("telegram.ts must only run on the server");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function sendTelegramHtml(html: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chatId) return;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: html,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("Telegram alert failed:", res.status, errText);
    }
  } catch (err) {
    console.error("Telegram request error:", err);
  }
}

export async function notifyAdminNewOrder(params: {
  orderNumber: string;
  userEmail: string;
  productName: string;
  packageLabel: string;
  totalUsd: number;
  deliveryType: string;
  status: string;
  targetInputs?: Record<string, string>;
  source?: "WEB" | "RESELLER_API";
}) {
  const targetLines = Object.entries(params.targetInputs || {})
    .filter(([, v]) => Boolean(v?.trim()))
    .map(([k, v]) => `• <b>${escapeHtml(k)}:</b> <code>${escapeHtml(v)}</code>`)
    .join("\n");

  const html = [
    `🛒 <b>طلب جديد — #${escapeHtml(params.orderNumber)}</b>`,
    `<b>المصدر:</b> ${params.source === "RESELLER_API" ? "Reseller API" : "Storefront"}`,
    `<b>العميل:</b> ${escapeHtml(params.userEmail)}`,
    `<b>المنتج:</b> ${escapeHtml(params.productName)} — ${escapeHtml(params.packageLabel)}`,
    `<b>القيمة:</b> <code>$${params.totalUsd.toFixed(2)}</code> (${escapeHtml(params.deliveryType)} · ${escapeHtml(params.status)})`,
    targetLines ? `\n<b>بيانات الشحن:</b>\n${targetLines}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  await sendTelegramHtml(html);
}

export async function notifyAdminLowStock(params: {
  productName: string;
  packageLabel: string;
  remainingStock: number;
}) {
  const html = [
    `⚠️ <b>تنبيه انخفاض مخزون — ADREN STORE</b>`,
    `<b>المنتج:</b> ${escapeHtml(params.productName)}`,
    `<b>الباقة:</b> ${escapeHtml(params.packageLabel)}`,
    `<b>المتبقي:</b> <code>${params.remainingStock}</code>`,
  ].join("\n");

  await sendTelegramHtml(html);
}

export async function notifyAdminNewDeposit(params: {
  depositCode: string;
  userEmail: string;
  method: string;
  amountUsd: number;
  netCreditUsd: number;
  transactionRef: string;
}) {
  const html = [
    `💳 <b>طلب إيداع جديد — #${escapeHtml(params.depositCode)}</b>`,
    `<b>العميل:</b> ${escapeHtml(params.userEmail)}`,
    `<b>الوسيلة:</b> ${escapeHtml(params.method)}`,
    `<b>المبلغ المرسل:</b> <code>$${params.amountUsd.toFixed(2)}</code> | <b>الصافي:</b> <code>$${params.netCreditUsd.toFixed(2)}</code>`,
    `<b>رقم العملية (TX Ref):</b> <code>${escapeHtml(params.transactionRef)}</code>`,
  ].join("\n");

  await sendTelegramHtml(html);
}

export async function notifyAdminNewTicket(params: {
  ticketCode: string;
  userEmail: string;
  category: string;
  subject: string;
  message: string;
}) {
  const preview =
    params.message.length > 260
      ? `${params.message.slice(0, 260)}...`
      : params.message;

  const html = [
    `🎫 <b>تذكرة دعم جديدة — #${escapeHtml(params.ticketCode)}</b>`,
    `<b>العميل:</b> ${escapeHtml(params.userEmail)}`,
    `<b>القسم:</b> ${escapeHtml(params.category)}`,
    `<b>العنوان:</b> ${escapeHtml(params.subject)}`,
    `<b>الرسالة:</b>\n${escapeHtml(preview)}`,
  ].join("\n");

  await sendTelegramHtml(html);
}
