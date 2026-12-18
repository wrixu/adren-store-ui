"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedContext, isOfficialAdminContext } from "@/lib/auth/guards";
import { mapRpcErrorMessage } from "@/lib/pricing";
import {
  notifyAdminCustomerTicketReply,
  notifyAdminLowStock,
  notifyAdminNewDeposit,
  notifyAdminNewOrder,
  notifyAdminNewTicket,
  type TelegramMessageRef,
} from "@/lib/telegram";
import type { Lang, OrderStatus } from "@/types/store";

export interface CheckoutLineInput {
  packageId: string;
  quantity: number;
  targetInputs: Record<string, string>;
}

export interface PlacedOrderResultItem {
  id: string;
  order_number: string;
  status: string;
  delivery_type: string;
  product_name_ar: string;
  product_name_en: string;
  package_label_ar: string;
  package_label_en: string;
  total_price_usd: number;
  target_inputs: Record<string, string>;
  codes: string[];
  remaining_stock: number;
  low_stock_alert: boolean;
}

async function persistTelegramRef(
  table: "orders" | "deposits" | "support_tickets",
  rowId: string,
  ref: TelegramMessageRef | null
) {
  if (!ref) return;
  try {
    const admin = createAdminClient();
    await admin
      .from(table)
      .update({
        telegram_chat_id: ref.chatId,
        telegram_thread_id: ref.threadId,
        telegram_message_id: ref.messageId,
      })
      .eq("id", rowId);
  } catch (err) {
    console.error(`Failed persisting Telegram ref on ${table}:`, err);
  }
}

export async function checkoutItemsAction(
  items: CheckoutLineInput[],
  idempotencyKey: string,
  lang: Lang
): Promise<
  | {
      ok: true;
      orders: PlacedOrderResultItem[];
      balanceUsd: number;
      replayed: boolean;
    }
  | { ok: false; error: string }
> {
  const ctx = await getAuthenticatedContext();
  if (!ctx.user || !ctx.profile) {
    return {
      ok: false,
      error: lang === "ar" ? "يرجى تسجيل الدخول أولاً." : "Please sign in first.",
    };
  }
  if (ctx.profile.is_banned) {
    return {
      ok: false,
      error:
        lang === "ar"
          ? "تم تقييد هذا الحساب. تواصل مع الدعم."
          : "This account is restricted.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const payload = items.map((item) => ({
    package_id: item.packageId,
    quantity: Math.max(1, Math.min(20, Math.floor(item.quantity || 1))),
    target_inputs: item.targetInputs || {},
  }));

  const { data, error } = await supabase.rpc("place_order", {
    p_items: payload,
    p_idempotency_key: idempotencyKey,
  });

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  const orders: PlacedOrderResultItem[] = Array.isArray(data?.orders)
    ? data.orders
    : [];
  const replayed = Boolean(data?.replayed);
  const balanceUsd = Number(data?.balance_usd ?? ctx.profile.balance_usd);

  if (!replayed && orders.length > 0) {
    const tasks: Promise<void>[] = [];
    for (const order of orders) {
      tasks.push(
        (async () => {
          const ref = await notifyAdminNewOrder({
            orderNumber: order.order_number,
            userEmail: ctx.profile!.email,
            productName: order.product_name_ar,
            packageLabel: order.package_label_ar,
            totalUsd: Number(order.total_price_usd),
            deliveryType: order.delivery_type,
            status: (order.status as OrderStatus) || "pending",
            targetInputs: order.target_inputs,
            source: "WEB",
          });
          await persistTelegramRef("orders", order.id, ref);
        })()
      );
      if (order.low_stock_alert) {
        tasks.push(
          notifyAdminLowStock({
            productName: order.product_name_ar,
            packageLabel: order.package_label_ar,
            remainingStock: Number(order.remaining_stock ?? 0),
          }).then(() => undefined)
        );
      }
    }
    await Promise.allSettled(tasks);
  }

  revalidatePath("/");
  revalidatePath("/orders");
  revalidatePath("/wallet");
  revalidatePath("/admin");

  return { ok: true, orders, balanceUsd, replayed };
}

export async function submitDepositAction(
  input: {
    paymentMethod: string;
    amountUsd: number;
    transactionRef: string;
    receiptPath: string;
    userNote: string;
  },
  lang: Lang
): Promise<{ ok: true; depositCode: string } | { ok: false; error: string }> {
  const ctx = await getAuthenticatedContext();
  if (!ctx.user || !ctx.profile) {
    return {
      ok: false,
      error: lang === "ar" ? "يرجى تسجيل الدخول أولاً." : "Please sign in first.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc("submit_deposit", {
    p_payment_method: input.paymentMethod,
    p_amount_usd: Number(input.amountUsd),
    p_transaction_ref: input.transactionRef,
    p_receipt_path: input.receiptPath,
    p_user_note: input.userNote,
  });

  if (error || !data) {
    return {
      ok: false,
      error: mapRpcErrorMessage(error?.message || "", lang),
    };
  }

  const ref = await notifyAdminNewDeposit({
    depositCode: data.deposit_code,
    userEmail: ctx.profile.email,
    method: data.payment_method,
    amountUsd: Number(data.amount_usd),
    netCreditUsd: Number(data.net_credit_usd),
    transactionRef: data.transaction_ref,
    userNote: data.user_note || input.userNote,
  });
  await persistTelegramRef("deposits", data.id, ref);

  revalidatePath("/wallet");
  revalidatePath("/admin");

  return { ok: true, depositCode: data.deposit_code };
}

export async function getReceiptSignedUrlAction(
  receiptPath: string
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const cleanPath = (receiptPath || "").trim();
  if (!cleanPath) {
    return { ok: false, error: "Empty receipt path" };
  }

  const ctx = await getAuthenticatedContext();
  if (!ctx.user || !ctx.profile) {
    return { ok: false, error: "Unauthorized" };
  }

  const isOwner = cleanPath.startsWith(`${ctx.user.id}/`);
  const isAdmin = isOfficialAdminContext(ctx);
  if (!isOwner && !isAdmin) {
    return { ok: false, error: "Forbidden" };
  }

  const adminClient = createAdminClient();
  const { data, error } = await adminClient.storage
    .from("deposit-receipts")
    .createSignedUrl(cleanPath, 120);

  if (error || !data?.signedUrl) {
    return { ok: false, error: error?.message || "Failed to generate URL" };
  }

  return { ok: true, url: data.signedUrl };
}

export async function updateProfileAction(
  input: { fullName: string; telegramUsername: string },
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await getAuthenticatedContext();
  if (!ctx.user || !ctx.profile) {
    return {
      ok: false,
      error: lang === "ar" ? "يرجى تسجيل الدخول أولاً." : "Please sign in first.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: input.fullName.trim().slice(0, 80),
      telegram_username: input.telegramUsername.trim().slice(0, 64),
    })
    .eq("id", ctx.user.id);

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  revalidatePath("/account");
  revalidatePath("/");
  return { ok: true };
}

export async function createApiKeyAction(
  label: string,
  lang: Lang
): Promise<
  | { ok: true; rawKey: string; keyPrefix: string }
  | { ok: false; error: string }
> {
  const ctx = await getAuthenticatedContext();
  if (!ctx.user || !ctx.profile) {
    return {
      ok: false,
      error: lang === "ar" ? "يرجى تسجيل الدخول أولاً." : "Please sign in first.",
    };
  }
  if (ctx.profile.is_banned) {
    return {
      ok: false,
      error: lang === "ar" ? "الحساب مقيّد." : "Account restricted.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const { count } = await supabase
    .from("api_keys")
    .select("*", { count: "exact", head: true })
    .eq("user_id", ctx.user.id)
    .eq("is_active", true);

  if ((count ?? 0) >= 5) {
    return {
      ok: false,
      error:
        lang === "ar"
          ? "الحد الأقصى 5 مفاتيح API نشطة."
          : "Maximum 5 active API keys allowed.",
    };
  }

  const rawKey = `adr_live_${crypto.randomBytes(24).toString("hex")}`;
  const keyPrefix = rawKey.slice(0, 15);
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

  const { error } = await supabase.from("api_keys").insert({
    user_id: ctx.user.id,
    label: label.trim().slice(0, 60) || "Production Key",
    key_prefix: keyPrefix,
    key_hash: keyHash,
  });

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  revalidatePath("/account");
  return { ok: true, rawKey, keyPrefix };
}

export async function revokeApiKeyAction(
  keyId: string,
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await getAuthenticatedContext();
  if (!ctx.user) {
    return { ok: false, error: lang === "ar" ? "غير مصرح." : "Unauthorized." };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("api_keys")
    .update({ is_active: false })
    .eq("id", keyId)
    .eq("user_id", ctx.user.id);

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  revalidatePath("/account");
  return { ok: true };
}

export async function createSupportTicketAction(
  input: {
    subject: string;
    category: "general" | "order_issue" | "deposit_issue" | "api_reseller";
    orderId: string | null;
    message: string;
  },
  lang: Lang
): Promise<{ ok: true; ticketCode: string } | { ok: false; error: string }> {
  const ctx = await getAuthenticatedContext();
  if (!ctx.user || !ctx.profile) {
    return {
      ok: false,
      error: lang === "ar" ? "يرجى تسجيل الدخول أولاً." : "Please sign in first.",
    };
  }

  const subject = input.subject.trim();
  const message = input.message.trim();
  if (subject.length < 3 || message.length < 3) {
    return {
      ok: false,
      error:
        lang === "ar"
          ? "يرجى كتابة عنوان ووصف واضح للمشكلة."
          : "Please enter a clear subject and description.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data: ticket, error: ticketErr } = await supabase
    .from("support_tickets")
    .insert({
      user_id: ctx.user.id,
      order_id: input.orderId || null,
      subject: subject.slice(0, 140),
      category: input.category,
      status: "open",
    })
    .select("*")
    .single();

  if (ticketErr || !ticket) {
    return {
      ok: false,
      error: mapRpcErrorMessage(ticketErr?.message || "", lang),
    };
  }

  const { error: msgErr } = await supabase.from("support_messages").insert({
    ticket_id: ticket.id,
    sender_id: ctx.user.id,
    sender_role: "customer",
    message: message.slice(0, 2000),
  });

  if (msgErr) {
    return { ok: false, error: mapRpcErrorMessage(msgErr.message, lang) };
  }

  const ref = await notifyAdminNewTicket({
    ticketCode: ticket.ticket_code,
    userEmail: ctx.profile.email,
    category: ticket.category,
    subject: ticket.subject,
    message,
  });
  await persistTelegramRef("support_tickets", ticket.id, ref);

  revalidatePath("/support");
  revalidatePath("/admin");

  return { ok: true, ticketCode: ticket.ticket_code };
}

export async function replySupportTicketAction(
  ticketId: string,
  message: string,
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await getAuthenticatedContext();
  if (!ctx.user || !ctx.profile) {
    return {
      ok: false,
      error: lang === "ar" ? "يرجى تسجيل الدخول." : "Please sign in.",
    };
  }

  const cleanMsg = message.trim();
  if (!cleanMsg) {
    return {
      ok: false,
      error: lang === "ar" ? "الرسالة فارغة." : "Message cannot be empty.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data: ticket } = await supabase
    .from("support_tickets")
    .select(
      "id, ticket_code, category, subject, user_id, telegram_chat_id, telegram_thread_id, telegram_message_id"
    )
    .eq("id", ticketId)
    .eq("user_id", ctx.user.id)
    .maybeSingle();

  if (!ticket) {
    return {
      ok: false,
      error: lang === "ar" ? "التذكرة غير موجودة." : "Ticket not found.",
    };
  }

  const { error } = await supabase.from("support_messages").insert({
    ticket_id: ticket.id,
    sender_id: ctx.user.id,
    sender_role: "customer",
    message: cleanMsg.slice(0, 2000),
  });

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  await supabase
    .from("support_tickets")
    .update({ status: "open", updated_at: new Date().toISOString() })
    .eq("id", ticket.id);

  const ref = await notifyAdminCustomerTicketReply({
    ticketCode: ticket.ticket_code,
    userEmail: ctx.profile.email,
    category: ticket.category,
    subject: ticket.subject,
    message: cleanMsg,
    existingRef: {
      chatId: ticket.telegram_chat_id,
      threadId: ticket.telegram_thread_id,
      messageId: ticket.telegram_message_id,
    },
  });

  if (ref && !ticket.telegram_message_id) {
    await persistTelegramRef("support_tickets", ticket.id, ref);
  }

  revalidatePath("/support");
  revalidatePath("/admin");
  return { ok: true };
}
