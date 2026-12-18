"use server";

import { revalidatePath } from "next/cache";
import { assertAdminAction } from "@/lib/auth/guards";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isOxaPayConfigured } from "@/lib/crypto/oxapay";
import { mapRpcErrorMessage } from "@/lib/pricing";
import { bulkEpinAdapter } from "@/lib/suppliers/bulkepin";
import { syncSupplierOrderStatus } from "@/lib/suppliers/router";
import type {
  BulkEpinCatalogKind,
  BulkEpinOrderKind,
  SupplierCatalogEntry,
  SupplierMetaConfig,
  SupplierOfferOption,
} from "@/lib/suppliers/types";
import {
  updateDepositOpsMessage,
  updateOrderOpsMessage,
  updateTicketOpsMessage,
  type TelegramMessageRef,
} from "@/lib/telegram";
import type {
  DeliveryType,
  FaqItem,
  FulfillmentMode,
  Lang,
  OrderStatus,
  ProductCustomField,
  VipTier,
} from "@/types/store";

type AuditActor = {
  id: string;
  email: string;
};

async function writeAdminAuditLog(
  actor: AuditActor,
  action: string,
  targetType: string,
  targetId: string,
  details: Record<string, unknown> = {}
) {
  try {
    const admin = createAdminClient();
    await admin.from("admin_audit_logs").insert({
      actor_id: actor.id,
      actor_email: actor.email,
      action,
      target_type: targetType,
      target_id: targetId,
      details,
    });
  } catch (err) {
    console.error("Failed writing admin_audit_logs:", err);
  }
}

export async function adminUpdateOrderStatusAction(
  orderId: string,
  newStatus: "processing" | "completed" | "rejected",
  note: string,
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  let adminId = "";
  let adminEmail = "";
  try {
    const ctx = await assertAdminAction();
    adminId = ctx.user?.id || "";
    adminEmail = ctx.profile?.email || ctx.user?.email || "admin";
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data: updatedOrder, error } = await supabase.rpc(
    "update_order_status",
    {
      p_order_id: orderId,
      p_new_status: newStatus,
      p_note: note,
    }
  );

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  if (updatedOrder) {
    const admin = createAdminClient();
    const { data: buyer } = await admin
      .from("profiles")
      .select("email")
      .eq("id", updatedOrder.user_id)
      .maybeSingle();

    const ref: TelegramMessageRef | null = await updateOrderOpsMessage({
      status: newStatus,
      deliveryType: updatedOrder.delivery_type,
      orderNumber: updatedOrder.order_number,
      userEmail: buyer?.email || "unknown",
      productName: updatedOrder.product_name_ar,
      packageLabel: updatedOrder.package_label_ar,
      totalUsd: Number(updatedOrder.total_price_usd),
      targetInputs:
        (updatedOrder.target_inputs as Record<string, string>) || {},
      adminEmail,
      deliveryNote: updatedOrder.delivery_note || "",
      rejectionReason: updatedOrder.rejection_reason || "",
      existingRef: {
        chatId: updatedOrder.telegram_chat_id,
        threadId: updatedOrder.telegram_thread_id,
        messageId: updatedOrder.telegram_message_id,
      },
    });

    if (ref && !updatedOrder.telegram_message_id) {
      await admin
        .from("orders")
        .update({
          telegram_chat_id: ref.chatId,
          telegram_thread_id: ref.threadId,
          telegram_message_id: ref.messageId,
        })
        .eq("id", updatedOrder.id);
    }

    await writeAdminAuditLog(
      { id: adminId, email: adminEmail },
      `order_${newStatus}`,
      "order",
      updatedOrder.order_number || orderId,
      { note }
    );
  }

  revalidatePath("/admin");
  revalidatePath("/orders");
  revalidatePath("/wallet");
  revalidatePath("/");
  return { ok: true };
}

export async function adminApproveDepositAction(
  depositId: string,
  adminNote: string,
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  let adminId = "";
  let adminEmail = "";
  try {
    const ctx = await assertAdminAction();
    adminId = ctx.user?.id || "";
    adminEmail = ctx.profile?.email || ctx.user?.email || "admin";
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data: updatedDep, error } = await supabase.rpc("approve_deposit", {
    p_deposit_id: depositId,
    p_admin_note: adminNote,
  });

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  if (updatedDep) {
    const admin = createAdminClient();
    const { data: buyer } = await admin
      .from("profiles")
      .select("email")
      .eq("id", updatedDep.user_id)
      .maybeSingle();

    const ref = await updateDepositOpsMessage({
      status: "approved",
      depositCode: updatedDep.deposit_code,
      userEmail: buyer?.email || "unknown",
      method: updatedDep.payment_method,
      amountUsd: Number(updatedDep.amount_usd),
      netCreditUsd: Number(updatedDep.net_credit_usd),
      transactionRef: updatedDep.transaction_ref,
      userNote: updatedDep.user_note || "",
      adminEmail,
      adminNote: updatedDep.admin_note || adminNote,
      existingRef: {
        chatId: updatedDep.telegram_chat_id,
        threadId: updatedDep.telegram_thread_id,
        messageId: updatedDep.telegram_message_id,
      },
    });

    if (ref && !updatedDep.telegram_message_id) {
      await admin
        .from("deposits")
        .update({
          telegram_chat_id: ref.chatId,
          telegram_thread_id: ref.threadId,
          telegram_message_id: ref.messageId,
        })
        .eq("id", updatedDep.id);
    }

    await writeAdminAuditLog(
      { id: adminId, email: adminEmail },
      "approve_deposit",
      "deposit",
      updatedDep.deposit_code || depositId,
      { amountUsd: updatedDep.amount_usd, netCreditUsd: updatedDep.net_credit_usd }
    );
  }

  revalidatePath("/admin");
  revalidatePath("/wallet");
  return { ok: true };
}

export async function adminRejectDepositAction(
  depositId: string,
  reason: string,
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  let adminId = "";
  let adminEmail = "";
  try {
    const ctx = await assertAdminAction();
    adminId = ctx.user?.id || "";
    adminEmail = ctx.profile?.email || ctx.user?.email || "admin";
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data: updatedDep, error } = await supabase.rpc("reject_deposit", {
    p_deposit_id: depositId,
    p_rejection_reason: reason,
  });

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  if (updatedDep) {
    const admin = createAdminClient();
    const { data: buyer } = await admin
      .from("profiles")
      .select("email")
      .eq("id", updatedDep.user_id)
      .maybeSingle();

    const ref = await updateDepositOpsMessage({
      status: "rejected",
      depositCode: updatedDep.deposit_code,
      userEmail: buyer?.email || "unknown",
      method: updatedDep.payment_method,
      amountUsd: Number(updatedDep.amount_usd),
      netCreditUsd: Number(updatedDep.net_credit_usd),
      transactionRef: updatedDep.transaction_ref,
      userNote: updatedDep.user_note || "",
      adminEmail,
      rejectionReason: updatedDep.rejection_reason || reason,
      existingRef: {
        chatId: updatedDep.telegram_chat_id,
        threadId: updatedDep.telegram_thread_id,
        messageId: updatedDep.telegram_message_id,
      },
    });

    if (ref && !updatedDep.telegram_message_id) {
      await admin
        .from("deposits")
        .update({
          telegram_chat_id: ref.chatId,
          telegram_thread_id: ref.threadId,
          telegram_message_id: ref.messageId,
        })
        .eq("id", updatedDep.id);
    }

    await writeAdminAuditLog(
      { id: adminId, email: adminEmail },
      "reject_deposit",
      "deposit",
      updatedDep.deposit_code || depositId,
      { reason }
    );
  }

  revalidatePath("/admin");
  revalidatePath("/wallet");
  return { ok: true };
}

export async function adminAdjustUserBalanceAction(
  targetUserId: string,
  amountUsd: number,
  reason: string,
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  let adminId = "";
  let adminEmail = "";
  try {
    const ctx = await assertAdminAction();
    adminId = ctx.user?.id || "";
    adminEmail = ctx.profile?.email || ctx.user?.email || "admin";
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data: adjustedProfile, error } = await supabase.rpc(
    "admin_adjust_balance",
    {
      p_target_user_id: targetUserId,
      p_amount_usd: Number(amountUsd),
      p_reason: reason,
    }
  );

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  await writeAdminAuditLog(
    { id: adminId, email: adminEmail },
    "adjust_balance",
    "profile",
    targetUserId,
    {
      targetEmail: (adjustedProfile as { email?: string } | null)?.email || targetUserId,
      amountUsd: Number(amountUsd),
      reason,
    }
  );

  revalidatePath("/admin");
  revalidatePath("/wallet");
  return { ok: true };
}

export async function adminSetUserRoleAction(
  targetUserId: string,
  newRole: "customer" | "admin",
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await assertAdminAction();
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.rpc("admin_set_user_role", {
    target_user_id: targetUserId,
    new_role: newRole,
  });

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  revalidatePath("/admin");
  revalidatePath("/account");
  revalidatePath("/leaderboard");
  return { ok: true };
}

export async function adminUpdateUserProfileAction(
  targetUserId: string,
  input: {
    vipTier: VipTier;
    vipDiscountPercent: number;
    isBanned: boolean;
  },
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  let actorId = "";
  let actorEmail = "";
  try {
    const ctx = await assertAdminAction();
    actorId = ctx.user?.id || "";
    actorEmail = ctx.profile?.email || ctx.user?.email || "admin";
    if (ctx.user?.id === targetUserId && input.isBanned) {
      return {
        ok: false,
        error:
          lang === "ar"
            ? "لا يمكنك حظر حساب الأدمن الخاص بك."
            : "Cannot ban your own admin account.",
      };
    }
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const admin = createAdminClient();
  if (input.isBanned) {
    const { data: targetRow } = await admin
      .from("profiles")
      .select("role")
      .eq("id", targetUserId)
      .maybeSingle();
    if (targetRow?.role === "admin") {
      const { count } = await admin
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "admin")
        .eq("is_banned", false)
        .neq("id", targetUserId);
      if ((count ?? 0) < 1) {
        return {
          ok: false,
          error:
            lang === "ar"
              ? "لا يمكن حظر آخر أدمن نشط في المتجر."
              : "Cannot ban the last remaining active admin.",
        };
      }
    }
  }

  const { data: updatedProf, error } = await admin
    .from("profiles")
    .update({
      vip_tier: input.vipTier,
      vip_discount_percent: Math.min(
        50,
        Math.max(0, Number(input.vipDiscountPercent || 0))
      ),
      is_banned: Boolean(input.isBanned),
      updated_at: new Date().toISOString(),
    })
    .eq("id", targetUserId)
    .select("email")
    .single();

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  await writeAdminAuditLog(
    { id: actorId, email: actorEmail },
    "update_user_profile",
    "profile",
    targetUserId,
    {
      targetEmail: updatedProf?.email || targetUserId,
      vipTier: input.vipTier,
      vipDiscountPercent: input.vipDiscountPercent,
      isBanned: input.isBanned,
    }
  );

  revalidatePath("/admin");
  return { ok: true };
}

export async function adminRevokeUserApiKeyAction(
  keyId: string,
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await assertAdminAction();
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("api_keys")
    .update({ is_active: false })
    .eq("id", keyId);

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  revalidatePath("/admin");
  revalidatePath("/account");
  return { ok: true };
}

export async function adminUpdatePaymentMethodAction(
  input: {
    id: string;
    accountAddress: string;
    accountLabelAr: string;
    accountLabelEn: string;
    instructionsAr: string;
    instructionsEn: string;
    feePercent: number;
    bonusPercent: number;
    minDepositUsd: number;
    maxDepositUsd: number;
    isEnabled: boolean;
  },
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  let actorId = "";
  let actorEmail = "";
  try {
    const ctx = await assertAdminAction();
    actorId = ctx.user?.id || "";
    actorEmail = ctx.profile?.email || ctx.user?.email || "admin";
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  if (input.id === "oxapay" && input.isEnabled && !isOxaPayConfigured()) {
    return {
      ok: false,
      error:
        lang === "ar"
          ? "أضف متغير OXAPAY_MERCHANT_API_KEY في إعدادات Vercel أولاً قبل تفعيل OxaPay."
          : "Configure OXAPAY_MERCHANT_API_KEY on the server before enabling OxaPay.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("payment_methods")
    .update({
      account_address: input.accountAddress.trim(),
      account_label_ar: input.accountLabelAr.trim(),
      account_label_en: input.accountLabelEn.trim(),
      instructions_ar: input.instructionsAr.trim(),
      instructions_en: input.instructionsEn.trim(),
      fee_percent: Math.min(50, Math.max(0, Number(input.feePercent || 0))),
      bonus_percent: Math.min(50, Math.max(0, Number(input.bonusPercent || 0))),
      min_deposit_usd: Math.max(0.5, Number(input.minDepositUsd || 1)),
      max_deposit_usd: Math.max(1, Number(input.maxDepositUsd || 5000)),
      is_enabled: Boolean(input.isEnabled),
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.id);

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  await writeAdminAuditLog(
    { id: actorId, email: actorEmail },
    "update_payment_method",
    "payment_method",
    input.id,
    {
      isEnabled: Boolean(input.isEnabled),
      feePercent: Number(input.feePercent || 0),
      minDepositUsd: Number(input.minDepositUsd || 1),
    }
  );

  revalidatePath("/admin");
  revalidatePath("/wallet");
  return { ok: true };
}

export async function adminUpdateStoreSettingsAction(
  input: {
    usdToSypRate: number;
    heroTitleAr: string;
    heroTitleEn: string;
    heroSubtitleAr: string;
    heroSubtitleEn: string;
    promoBannerEnabled: boolean;
    promoBannerTextAr: string;
    promoBannerTextEn: string;
    liveTickerEnabled: boolean;
    telegramSupportUrl: string;
    whatsappSupportNumber: string;
    termsAr: string;
    termsEn: string;
    refundAr: string;
    refundEn: string;
    faqContent: FaqItem[];
  },
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await assertAdminAction();
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  if (Number(input.usdToSypRate) <= 0) {
    return {
      ok: false,
      error: lang === "ar" ? "سعر الصرف غير صالح." : "Invalid exchange rate.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("store_settings")
    .update({
      usd_to_syp_rate: Number(input.usdToSypRate),
      hero_banner_title_ar: input.heroTitleAr.trim(),
      hero_banner_title_en: input.heroTitleEn.trim(),
      hero_banner_subtitle_ar: input.heroSubtitleAr.trim(),
      hero_banner_subtitle_en: input.heroSubtitleEn.trim(),
      promo_banner_enabled: Boolean(input.promoBannerEnabled),
      promo_banner_text_ar: input.promoBannerTextAr.trim(),
      promo_banner_text_en: input.promoBannerTextEn.trim(),
      live_ticker_enabled: Boolean(input.liveTickerEnabled),
      telegram_support_url: input.telegramSupportUrl.trim(),
      whatsapp_support_number: input.whatsappSupportNumber.trim(),
      terms_content_ar: input.termsAr.trim(),
      terms_content_en: input.termsEn.trim(),
      refund_policy_ar: input.refundAr.trim(),
      refund_policy_en: input.refundEn.trim(),
      faq_content: input.faqContent,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  revalidatePath("/");
  revalidatePath("/wallet");
  revalidatePath("/support");
  revalidatePath("/faq");
  revalidatePath("/terms");
  revalidatePath("/refund-policy");
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminUpsertCategoryAction(
  input: {
    id?: string;
    slug: string;
    nameAr: string;
    nameEn: string;
    sortOrder: number;
    isActive: boolean;
  },
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await assertAdminAction();
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const supabase = await createServerSupabaseClient();
  const payload = {
    slug: input.slug.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "_"),
    name_ar: input.nameAr.trim(),
    name_en: input.nameEn.trim(),
    sort_order: Number(input.sortOrder || 0),
    is_active: Boolean(input.isActive),
  };

  const query = input.id
    ? supabase.from("categories").update(payload).eq("id", input.id)
    : supabase.from("categories").insert(payload);

  const { error } = await query;
  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminUploadProductImageAction(
  formData: FormData,
  lang: Lang
): Promise<{ ok: true; publicUrl: string } | { ok: false; error: string }> {
  try {
    await assertAdminAction();
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return {
      ok: false,
      error: lang === "ar" ? "يرجى اختيار ملف صورة صالح." : "Please select a valid image.",
    };
  }

  const allowedTypes = [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/svg+xml",
  ];
  if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
    return {
      ok: false,
      error:
        lang === "ar"
          ? "الصيغة المسموحة PNG/JPG/WEBP/SVG بحد أقصى 5MB."
          : "Allowed formats: PNG/JPG/WEBP/SVG up to 5MB.",
    };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const path = `catalog/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const admin = createAdminClient();
  const { error } = await admin.storage
    .from("product-images")
    .upload(path, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    return { ok: false, error: error.message };
  }

  const { data } = admin.storage.from("product-images").getPublicUrl(path);
  return { ok: true, publicUrl: data.publicUrl };
}

export async function adminUpsertProductAction(
  input: {
    id?: string;
    slug: string;
    categoryId: string;
    nameAr: string;
    nameEn: string;
    brandTag: string;
    subtitleAr: string;
    subtitleEn: string;
    deliveryType: DeliveryType;
    deliverySpeedAr: string;
    deliverySpeedEn: string;
    imageUrl: string;
    accentHex: string;
    surfaceTint: string;
    customFields: ProductCustomField[];
    isFeatured: boolean;
    isBestSeller: boolean;
    isActive: boolean;
    sortOrder: number;
  },
  lang: Lang
): Promise<{ ok: true; productId: string } | { ok: false; error: string }> {
  try {
    await assertAdminAction();
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const supabase = await createServerSupabaseClient();
  const payload = {
    slug: input.slug.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "-"),
    category_id: input.categoryId,
    name_ar: input.nameAr.trim(),
    name_en: input.nameEn.trim(),
    brand_tag: input.brandTag.trim().toUpperCase(),
    subtitle_ar: input.subtitleAr.trim(),
    subtitle_en: input.subtitleEn.trim(),
    delivery_type: input.deliveryType,
    delivery_speed_ar: input.deliverySpeedAr.trim(),
    delivery_speed_en: input.deliverySpeedEn.trim(),
    image_url: input.imageUrl.trim(),
    accent_hex: input.accentHex.trim() || "#10B981",
    surface_tint: input.surfaceTint.trim() || "#121821",
    custom_fields: input.customFields,
    is_featured: Boolean(input.isFeatured),
    is_best_seller: Boolean(input.isBestSeller),
    is_active: Boolean(input.isActive),
    sort_order: Number(input.sortOrder || 0),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = input.id
    ? await supabase
        .from("products")
        .update(payload)
        .eq("id", input.id)
        .select("id")
        .single()
    : await supabase.from("products").insert(payload).select("id").single();

  if (error || !data) {
    return { ok: false, error: mapRpcErrorMessage(error?.message || "", lang) };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true, productId: data.id };
}

export async function adminUpsertPackageAction(
  input: {
    id?: string;
    productId: string;
    slug: string;
    labelAr: string;
    labelEn: string;
    priceUsd: number;
    silverPriceUsd: number | null;
    noirPriceUsd: number | null;
    costUsd: number;
    manualStock: number;
    lowStockThreshold: number;
    isPopular: boolean;
    isActive: boolean;
    sortOrder: number;
    fulfillmentMode?: FulfillmentMode;
    supplierProvider?: string | null;
    supplierProductId?: string | null;
    supplierMeta?: SupplierMetaConfig;
    maxSupplierCostUsd?: number | null;
    autoFallbackToManual?: boolean;
  },
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  let actor: AuditActor;
  try {
    const ctx = await assertAdminAction();
    actor = {
      id: ctx.user!.id,
      email: ctx.profile?.email || ctx.user?.email || "admin",
    };
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const fulfillmentMode: FulfillmentMode =
    input.fulfillmentMode === "vault" ||
    input.fulfillmentMode === "supplier_api" ||
    input.fulfillmentMode === "manual"
      ? input.fulfillmentMode
      : "manual";

  const cleanSupplierProvider =
    fulfillmentMode === "supplier_api"
      ? (input.supplierProvider || "bulkepin").trim().toLowerCase()
      : null;

  const cleanSupplierProductId =
    fulfillmentMode === "supplier_api"
      ? (input.supplierProductId || "").trim() || null
      : null;

  const metaKind = input.supplierMeta?.kind || "topups";
  const isKindSelfKeyed =
    metaKind === "telegram-stars" ||
    metaKind === "telegram-premium" ||
    metaKind === "steam-topup";

  if (
    fulfillmentMode === "supplier_api" &&
    !cleanSupplierProductId &&
    !isKindSelfKeyed
  ) {
    return {
      ok: false,
      error:
        lang === "ar"
          ? "يرجى اختيار منتج وعرض من كتالوج Bulk Epin أو إدخال معرف عرض المورد."
          : "Please select or enter a supplier offer ID for supplier API mode.",
    };
  }

  const maxCost =
    fulfillmentMode === "supplier_api" &&
    input.maxSupplierCostUsd !== null &&
    input.maxSupplierCostUsd !== undefined &&
    Number(input.maxSupplierCostUsd) > 0
      ? Number(Number(input.maxSupplierCostUsd).toFixed(4))
      : null;

  const supabase = await createServerSupabaseClient();
  const payload = {
    product_id: input.productId,
    slug: input.slug.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "-"),
    label_ar: input.labelAr.trim(),
    label_en: input.labelEn.trim(),
    price_usd: Number(input.priceUsd),
    silver_price_usd:
      input.silverPriceUsd && input.silverPriceUsd > 0
        ? Number(input.silverPriceUsd)
        : null,
    noir_price_usd:
      input.noirPriceUsd && input.noirPriceUsd > 0
        ? Number(input.noirPriceUsd)
        : null,
    manual_stock: Math.max(0, Math.floor(Number(input.manualStock || 0))),
    low_stock_threshold: Math.max(
      0,
      Math.floor(Number(input.lowStockThreshold || 5))
    ),
    is_popular: Boolean(input.isPopular),
    is_active: Boolean(input.isActive),
    sort_order: Number(input.sortOrder || 0),
    fulfillment_mode: fulfillmentMode,
    supplier_provider: cleanSupplierProvider,
    supplier_product_id: cleanSupplierProductId || (isKindSelfKeyed ? metaKind : null),
    supplier_meta:
      fulfillmentMode === "supplier_api" ? input.supplierMeta || {} : {},
    max_supplier_cost_usd: maxCost,
    auto_fallback_to_manual: input.autoFallbackToManual !== false,
  };

  const { data, error } = input.id
    ? await supabase
        .from("product_packages")
        .update(payload)
        .eq("id", input.id)
        .select("id")
        .single()
    : await supabase.from("product_packages").insert(payload).select("id").single();

  if (error || !data) {
    return { ok: false, error: mapRpcErrorMessage(error?.message || "", lang) };
  }

  const { error: costErr } = await supabase.from("product_package_costs").upsert({
    package_id: data.id,
    cost_usd: Math.max(0, Number(input.costUsd || 0)),
    updated_at: new Date().toISOString(),
  });

  if (costErr) {
    return { ok: false, error: mapRpcErrorMessage(costErr.message, lang) };
  }

  await writeAdminAuditLog(actor, "upsert_package", "product_package", data.id, {
    slug: payload.slug,
    fulfillment_mode: payload.fulfillment_mode,
    supplier_provider: payload.supplier_provider,
    supplier_product_id: payload.supplier_product_id,
    max_supplier_cost_usd: payload.max_supplier_cost_usd,
  });

  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminBulkAddCodesAction(
  packageId: string,
  rawLines: string,
  lang: Lang
): Promise<
  { ok: true; added: number; skipped: number } | { ok: false; error: string }
> {
  try {
    await assertAdminAction();
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const uniqueCodes = Array.from(
    new Set(
      rawLines
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length >= 3)
    )
  );

  if (uniqueCodes.length === 0) {
    return {
      ok: false,
      error:
        lang === "ar"
          ? "لم يتم العثور على أكواد صالحة (3 أحرف على الأقل لكل سطر)."
          : "No valid codes found (minimum 3 characters per line).",
    };
  }

  const supabase = await createServerSupabaseClient();
  const rows = uniqueCodes.map((code) => ({
    package_id: packageId,
    code,
    status: "available",
  }));

  const { data, error } = await supabase
    .from("digital_codes")
    .upsert(rows, { onConflict: "package_id,code", ignoreDuplicates: true })
    .select("id");

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  const added = data?.length ?? 0;
  const skipped = uniqueCodes.length - added;

  revalidatePath("/admin");
  revalidatePath("/");
  return { ok: true, added, skipped };
}

export async function adminRevokeDigitalCodeAction(
  codeId: string,
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await assertAdminAction();
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("digital_codes")
    .update({ status: "revoked" })
    .eq("id", codeId)
    .eq("status", "available");

  if (error) {
    return { ok: false, error: mapRpcErrorMessage(error.message, lang) };
  }

  revalidatePath("/admin");
  revalidatePath("/");
  return { ok: true };
}

export async function adminReplyTicketAction(
  ticketId: string,
  message: string,
  newStatus: "answered" | "closed",
  lang: Lang
): Promise<{ ok: true } | { ok: false; error: string }> {
  let adminId = "";
  let adminEmail = "";
  try {
    const ctx = await assertAdminAction();
    adminId = ctx.user!.id;
    adminEmail = ctx.profile?.email || ctx.user?.email || "admin";
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const cleanMsg = message.trim();
  const supabase = await createServerSupabaseClient();

  if (cleanMsg) {
    const { error: msgErr } = await supabase.from("support_messages").insert({
      ticket_id: ticketId,
      sender_id: adminId,
      sender_role: "admin",
      message: cleanMsg.slice(0, 2000),
    });
    if (msgErr) {
      return { ok: false, error: mapRpcErrorMessage(msgErr.message, lang) };
    }
  }

  const { data: ticket, error: ticketErr } = await supabase
    .from("support_tickets")
    .update({ status: newStatus, updated_at: new Date().toISOString() })
    .eq("id", ticketId)
    .select(
      "id, ticket_code, user_id, category, subject, telegram_chat_id, telegram_thread_id, telegram_message_id"
    )
    .single();

  if (ticketErr) {
    return { ok: false, error: mapRpcErrorMessage(ticketErr.message, lang) };
  }

  if (ticket) {
    const admin = createAdminClient();
    const { data: customer } = await admin
      .from("profiles")
      .select("email")
      .eq("id", ticket.user_id)
      .maybeSingle();

    const ref = await updateTicketOpsMessage({
      state: newStatus === "closed" ? "closed" : "admin_replied",
      ticketCode: ticket.ticket_code,
      userEmail: customer?.email || "unknown",
      category: ticket.category,
      subject: ticket.subject,
      messagePreview: cleanMsg || undefined,
      adminEmail,
      existingRef: {
        chatId: ticket.telegram_chat_id,
        threadId: ticket.telegram_thread_id,
        messageId: ticket.telegram_message_id,
      },
    });

    if (ref && !ticket.telegram_message_id) {
      await admin
        .from("support_tickets")
        .update({
          telegram_chat_id: ref.chatId,
          telegram_thread_id: ref.threadId,
          telegram_message_id: ref.messageId,
        })
        .eq("id", ticket.id);
    }
  }

  revalidatePath("/admin");
  revalidatePath("/support");
  return { ok: true };
}

export async function adminSyncSupplierOrderAction(
  orderId: string,
  lang: Lang
): Promise<
  | { ok: true; status: OrderStatus; supplierStatus?: string }
  | { ok: false; error: string }
> {
  let actor: AuditActor;
  try {
    const ctx = await assertAdminAction();
    actor = {
      id: ctx.user!.id,
      email: ctx.profile?.email || ctx.user?.email || "admin",
    };
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const res = await syncSupplierOrderStatus(orderId);
  if (!res.ok) {
    return {
      ok: false,
      error:
        res.error ||
        (lang === "ar"
          ? "تعذر مزامنة حالة الطلب مع المورد."
          : "Failed syncing supplier order status."),
    };
  }

  await writeAdminAuditLog(actor, "sync_supplier_order", "order", orderId, {
    resulting_status: res.status,
    supplier_status: res.supplierStatus ?? null,
  });

  revalidatePath("/admin");
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/wallet");
  return { ok: true, status: res.status, supplierStatus: res.supplierStatus };
}

export async function adminSearchBulkEpinCatalogAction(
  kind: BulkEpinCatalogKind,
  search: string,
  lang: Lang
): Promise<
  | { ok: true; items: SupplierCatalogEntry[]; hasMore: boolean }
  | { ok: false; error: string }
> {
  try {
    await assertAdminAction();
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const res = await bulkEpinAdapter.listCatalog({
    kind,
    search,
    limit: 60,
    offset: 0,
  });
  if (!res.ok) {
    return { ok: false, error: res.error };
  }
  return { ok: true, items: res.items, hasMore: res.hasMore };
}

export async function adminFetchBulkEpinOffersAction(
  kind: BulkEpinOrderKind,
  id: string,
  lang: Lang
): Promise<
  | { ok: true; offers: SupplierOfferOption[]; note?: string; rates?: unknown }
  | { ok: false; error: string }
> {
  try {
    await assertAdminAction();
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const res = await bulkEpinAdapter.listOffers({ kind, id });
  if (!res.ok) {
    return { ok: false, error: res.error };
  }
  return { ok: true, offers: res.offers, note: res.note, rates: res.rates };
}

export async function adminGetBulkEpinHealthAction(lang: Lang): Promise<
  | {
      ok: true;
      balanceUsd: number;
      currency: string;
      webhookConfigured: boolean;
      webhookEnabled: boolean;
    }
  | { ok: false; error: string }
> {
  try {
    await assertAdminAction();
  } catch (err) {
    return {
      ok: false,
      error: mapRpcErrorMessage((err as Error).message, lang),
    };
  }

  const bal = await bulkEpinAdapter.getBalance();
  if (!bal.ok) {
    return { ok: false, error: bal.error };
  }
  return {
    ok: true,
    balanceUsd: bal.balanceUsd,
    currency: bal.currency,
    webhookConfigured: Boolean(bal.webhookConfigured),
    webhookEnabled: Boolean(bal.webhookEnabled),
  };
}
