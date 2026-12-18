"use server";

import { revalidatePath } from "next/cache";
import { assertAdminAction } from "@/lib/auth/guards";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isOxaPayConfigured } from "@/lib/crypto/oxapay";
import { mapRpcErrorMessage } from "@/lib/pricing";
import {
  bulkEpinAdapter,
  normalizeBulkEpinMeta,
} from "@/lib/suppliers/bulkepin";
import { computeMarkedUpPrice, DEFAULT_MARKUP_RULE } from "@/lib/suppliers/pricing";
import { syncSupplierOrderStatus } from "@/lib/suppliers/router";
import type {
  BulkEpinCatalogKind,
  BulkEpinOrderKind,
  SupplierCatalogEntry,
  SupplierMarkupRule,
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

export interface ImporterCatalogItem {
  id: string;
  orderKind: BulkEpinOrderKind;
  name: string;
  note?: string | null;
  region?: string | null;
  platform?: string | null;
  imageUrl?: string | null;
}

const TELEGRAM_SYNTHETIC_PRODUCTS: ImporterCatalogItem[] = [
  {
    id: "telegram-stars",
    orderKind: "telegram-stars",
    name: "Telegram Stars (Direct)",
    note: "Direct username stars top-up (50-10000 stars)",
    region: "GLOBAL",
    platform: "Telegram",
    imageUrl: null,
  },
  {
    id: "telegram-premium",
    orderKind: "telegram-premium",
    name: "Telegram Premium (Direct Gift)",
    note: "Direct 3, 6, or 12 months Telegram Premium gift",
    region: "GLOBAL",
    platform: "Telegram",
    imageUrl: null,
  },
];

export async function adminSearchBulkEpinImporterAction(
  tab: "all" | "topups" | "giftcards" | "gamekeys" | "telegram",
  search: string,
  lang: Lang
): Promise<
  | { ok: true; items: ImporterCatalogItem[] }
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

  const q = search.trim().toLowerCase();
  const matchingTelegram = TELEGRAM_SYNTHETIC_PRODUCTS.filter(
    (item) =>
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q)
  );

  if (tab === "telegram") {
    return { ok: true, items: matchingTelegram };
  }

  const kindsToFetch: BulkEpinCatalogKind[] =
    tab === "all" ? ["topups", "giftcards", "gamekeys"] : [tab];
  const limitPerKind = tab === "all" ? 35 : 80;

  const responses = await Promise.all(
    kindsToFetch.map((kind) =>
      bulkEpinAdapter.listCatalog({
        kind,
        search: search.trim(),
        limit: limitPerKind,
        offset: 0,
      })
    )
  );

  const items: ImporterCatalogItem[] = [];
  if (tab === "all") {
    items.push(...matchingTelegram);
  }

  let anySuccess = tab === "all" && matchingTelegram.length > 0;
  let lastError = "";

  for (let i = 0; i < responses.length; i++) {
    const res = responses[i];
    const kind = kindsToFetch[i];
    if (res.ok) {
      anySuccess = true;
      for (const entry of res.items) {
        items.push({
          id: entry.id,
          orderKind: kind,
          name: entry.name,
          note: entry.note,
          region: entry.region,
          platform: entry.platform,
          imageUrl: entry.imageUrl,
        });
      }
    } else {
      lastError = res.error;
    }
  }

  if (!anySuccess && lastError) {
    return { ok: false, error: lastError };
  }

  return { ok: true, items };
}

function buildOfferSignature(
  supplierProductId: string | null | undefined,
  fixedParams: Record<string, unknown> | undefined
): string {
  const key = (supplierProductId || "").trim();
  const sortedEntries = Object.entries(fixedParams || {})
    .filter(([, v]) => v !== undefined && v !== null)
    .sort(([a], [b]) => a.localeCompare(b));
  return `${key}::${JSON.stringify(sortedEntries)}`;
}

function buildPackageSlug(label: string, idx: number, used: Set<string>): string {
  const base =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 44) || `pkg-${idx + 1}`;
  let candidate = base;
  let n = 2;
  while (used.has(candidate)) {
    candidate = `${base.slice(0, 38)}-${n++}`;
  }
  used.add(candidate);
  return candidate;
}

export async function adminBulkImportBulkEpinAction(
  input: {
    target:
      | {
          mode: "new";
          categoryId: string;
          nameAr: string;
          nameEn: string;
          subtitleAr: string;
          subtitleEn: string;
          imageUrl: string;
          deliveryType: DeliveryType;
          customFields: ProductCustomField[];
        }
      | {
          mode: "existing";
          productId: string;
          fallbackCustomFields?: ProductCustomField[];
        };
    markupRule: SupplierMarkupRule;
    offers: Array<{
      supplierProductId: string;
      labelAr: string;
      labelEn: string;
      costUsd: number;
      priceUsd: number;
      supplierMeta: SupplierMetaConfig;
    }>;
  },
  lang: Lang
): Promise<
  | {
      ok: true;
      productId: string;
      createdCount: number;
      updatedCount: number;
      skippedCount: number;
    }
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

  if (!Array.isArray(input.offers) || input.offers.length === 0) {
    return {
      ok: false,
      error:
        lang === "ar"
          ? "يرجى تحديد باقة واحدة على الأقل للاستيراد."
          : "Select at least one offer to import.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const admin = createAdminClient();
  let targetProductId = "";

  if (input.target.mode === "new") {
    const t = input.target;
    const rawBaseSlug = (t.nameEn || t.nameAr || "product")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 44);
    let uniqueSlug = rawBaseSlug || `prod-${Date.now().toString(36).slice(-5)}`;

    const { data: existingSlug } = await admin
      .from("products")
      .select("id")
      .eq("slug", uniqueSlug)
      .maybeSingle();
    if (existingSlug) {
      uniqueSlug = `${uniqueSlug}-${Date.now().toString(36).slice(-4)}`;
    }

    const brandTag =
      t.nameEn
        .replace(/[^a-zA-Z0-9\s]/g, "")
        .trim()
        .slice(0, 12)
        .toUpperCase() || "ADREN";

    const { data: insertedProd, error: prodErr } = await supabase
      .from("products")
      .insert({
        slug: uniqueSlug,
        category_id: t.categoryId,
        name_ar: t.nameAr.trim(),
        name_en: t.nameEn.trim(),
        brand_tag: brandTag,
        subtitle_ar: t.subtitleAr.trim(),
        subtitle_en: t.subtitleEn.trim(),
        delivery_type: t.deliveryType,
        delivery_speed_ar: "فوري",
        delivery_speed_en: "Instant",
        image_url: t.imageUrl.trim(),
        accent_hex: "#10B981",
        surface_tint: "#121821",
        custom_fields: t.customFields || [],
        is_featured: false,
        is_best_seller: false,
        is_active: true,
        sort_order: 100,
      })
      .select("id")
      .single();

    if (prodErr || !insertedProd) {
      return {
        ok: false,
        error: mapRpcErrorMessage(prodErr?.message || "", lang),
      };
    }
    targetProductId = insertedProd.id;
  } else {
    targetProductId = input.target.productId;
    const { data: existingProd } = await supabase
      .from("products")
      .select("id, custom_fields")
      .eq("id", targetProductId)
      .maybeSingle();
    if (!existingProd) {
      return {
        ok: false,
        error:
          lang === "ar"
            ? "المنتج المحدد غير موجود."
            : "Target product not found.",
      };
    }
    const existingFields = Array.isArray(existingProd.custom_fields)
      ? existingProd.custom_fields
      : [];
    if (
      existingFields.length === 0 &&
      input.target.fallbackCustomFields &&
      input.target.fallbackCustomFields.length > 0
    ) {
      await supabase
        .from("products")
        .update({ custom_fields: input.target.fallbackCustomFields })
        .eq("id", targetProductId);
    }
  }

  // Inspect existing packages on target product to prevent duplicates
  const { data: existingPkgs } = await admin
    .from("product_packages")
    .select("id, slug, supplier_product_id, supplier_meta")
    .eq("product_id", targetProductId);

  const usedSlugs = new Set<string>(
    (existingPkgs ?? []).map((p) => String(p.slug || ""))
  );
  const existingBySig = new Map<string, string>();
  for (const p of existingPkgs ?? []) {
    if (p.supplier_product_id) {
      const meta = normalizeBulkEpinMeta(p.supplier_product_id, p.supplier_meta);
      existingBySig.set(
        buildOfferSignature(p.supplier_product_id, meta.fixed_params),
        p.id
      );
    }
  }

  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < input.offers.length; i++) {
    const offer = input.offers[i];
    const cleanCost = Math.max(0, Number(offer.costUsd || 0));
    const cleanPrice = Number(offer.priceUsd || 0);
    if (cleanPrice <= 0) {
      skippedCount++;
      continue;
    }

    const enrichedMeta: SupplierMetaConfig = {
      ...offer.supplierMeta,
      markup_rule: input.markupRule,
    };
    const sig = buildOfferSignature(
      offer.supplierProductId,
      enrichedMeta.fixed_params
    );
    const existingPkgId = existingBySig.get(sig);

    if (existingPkgId) {
      const { error: updErr } = await supabase
        .from("product_packages")
        .update({
          price_usd: Number(cleanPrice.toFixed(4)),
          fulfillment_mode: "supplier_api",
          supplier_provider: "bulkepin",
          supplier_product_id: offer.supplierProductId.trim(),
          supplier_meta: enrichedMeta,
          max_supplier_cost_usd: null,
          auto_fallback_to_manual: true,
        })
        .eq("id", existingPkgId);

      if (updErr) {
        skippedCount++;
        continue;
      }

      await supabase.from("product_package_costs").upsert({
        package_id: existingPkgId,
        cost_usd: Number(cleanCost.toFixed(4)),
        updated_at: new Date().toISOString(),
      });
      updatedCount++;
      continue;
    }

    const pkgSlug = buildPackageSlug(
      offer.labelEn || offer.supplierProductId,
      i,
      usedSlugs
    );

    const { data: insertedPkg, error: pkgErr } = await supabase
      .from("product_packages")
      .insert({
        product_id: targetProductId,
        slug: pkgSlug,
        label_ar: offer.labelAr.trim() || offer.labelEn.trim(),
        label_en: offer.labelEn.trim() || offer.labelAr.trim(),
        price_usd: Number(cleanPrice.toFixed(4)),
        silver_price_usd: null,
        noir_price_usd: null,
        manual_stock: 0,
        low_stock_threshold: 5,
        is_popular: i === 0,
        is_active: true,
        sort_order: (existingPkgs?.length ?? 0) + i + 1,
        fulfillment_mode: "supplier_api",
        supplier_provider: "bulkepin",
        supplier_product_id: offer.supplierProductId.trim(),
        supplier_meta: enrichedMeta,
        max_supplier_cost_usd: null,
        auto_fallback_to_manual: true,
      })
      .select("id")
      .single();

    if (pkgErr || !insertedPkg) {
      skippedCount++;
      continue;
    }

    await supabase.from("product_package_costs").upsert({
      package_id: insertedPkg.id,
      cost_usd: Number(cleanCost.toFixed(4)),
      updated_at: new Date().toISOString(),
    });
    existingBySig.set(sig, insertedPkg.id);
    createdCount++;
  }

  await writeAdminAuditLog(
    actor,
    "bulk_import_bulkepin",
    "product",
    targetProductId,
    {
      created_count: createdCount,
      updated_count: updatedCount,
      skipped_count: skippedCount,
      markup_rule: input.markupRule,
    }
  );

  revalidatePath("/");
  revalidatePath("/admin");

  return {
    ok: true,
    productId: targetProductId,
    createdCount,
    updatedCount,
    skippedCount,
  };
}

export async function adminSyncBulkEpinPricesAction(
  options: {
    autoUpdateSellingPrice: boolean;
    defaultMarkupPercent?: number;
  },
  lang: Lang
): Promise<
  | {
      ok: true;
      updatedCount: number;
      priceUpdatedCount: number;
      lossCount: number;
      skippedCount: number;
      totalChecked: number;
    }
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

  const admin = createAdminClient();
  const [{ data: packages }, { data: costRows }] = await Promise.all([
    admin
      .from("product_packages")
      .select(
        "id, price_usd, supplier_product_id, supplier_meta, max_supplier_cost_usd"
      )
      .eq("fulfillment_mode", "supplier_api")
      .eq("supplier_provider", "bulkepin"),
    admin.from("product_package_costs").select("package_id, cost_usd"),
  ]);

  const linked = packages ?? [];
  if (linked.length === 0) {
    return {
      ok: true,
      updatedCount: 0,
      priceUpdatedCount: 0,
      lossCount: 0,
      skippedCount: 0,
      totalChecked: 0,
    };
  }

  const existingCostMap = new Map(
    (costRows ?? []).map((c) => [c.package_id as string, Number(c.cost_usd ?? 0)])
  );

  type SyncGroup = {
    kind: BulkEpinOrderKind;
    parentId: string;
    items: typeof linked;
  };
  const groups = new Map<string, SyncGroup>();

  for (const pkg of linked) {
    const meta = normalizeBulkEpinMeta(pkg.supplier_product_id, pkg.supplier_meta);
    const kind = (meta.kind || "topups") as BulkEpinOrderKind;
    const parentId =
      kind === "telegram-stars" ||
      kind === "telegram-premium" ||
      kind === "steam-topup"
        ? ""
        : String(meta.parent_id || "");

    const groupKey = `${kind}::${parentId}`;
    const existing = groups.get(groupKey);
    if (existing) {
      existing.items.push(pkg);
    } else {
      groups.set(groupKey, { kind, parentId, items: [pkg] });
    }
  }

  const fallbackRule: SupplierMarkupRule = {
    markup_type: "percent",
    markup_value: Number(options.defaultMarkupPercent ?? DEFAULT_MARKUP_RULE.markup_value),
    rounding: "none",
  };

  let updatedCount = 0;
  let priceUpdatedCount = 0;
  let lossCount = 0;
  let skippedCount = 0;

  const groupList = Array.from(groups.values());
  const CONCURRENCY = 5;

  for (let i = 0; i < groupList.length; i += CONCURRENCY) {
    const slice = groupList.slice(i, i + CONCURRENCY);
    const offersResults = await Promise.all(
      slice.map(async (g) => {
        if (
          !g.parentId &&
          g.kind !== "telegram-stars" &&
          g.kind !== "telegram-premium" &&
          g.kind !== "steam-topup"
        ) {
          return { group: g, res: { ok: false as const, error: "Missing parent_id" } };
        }
        const res = await bulkEpinAdapter.listOffers({
          kind: g.kind,
          id: g.parentId || undefined,
        });
        return { group: g, res };
      })
    );

    for (const { group, res } of offersResults) {
      if (!res.ok) {
        skippedCount += group.items.length;
        continue;
      }

      for (const pkg of group.items) {
        const meta = normalizeBulkEpinMeta(
          pkg.supplier_product_id,
          pkg.supplier_meta
        );
        const match = res.offers.find((o) => {
          if (o.productKey !== (pkg.supplier_product_id || meta.product_key)) {
            return false;
          }
          if (group.kind === "telegram-stars") {
            return (
              Number(o.fixedParams?.quantity) ===
              Number(meta.fixed_params?.quantity)
            );
          }
          if (group.kind === "telegram-premium") {
            return (
              Number(o.fixedParams?.months) === Number(meta.fixed_params?.months)
            );
          }
          if (group.kind === "steam-gift" && meta.fixed_params?.sub_id) {
            return (
              Number(o.fixedParams?.sub_id) === Number(meta.fixed_params.sub_id)
            );
          }
          return true;
        });

        if (!match || match.priceUsd <= 0) {
          skippedCount++;
          continue;
        }

        const liveCost = Number(match.priceUsd.toFixed(4));
        const prevCost = existingCostMap.get(pkg.id) ?? 0;
        let sellingPrice = Number(pkg.price_usd);

        await admin.from("product_package_costs").upsert({
          package_id: pkg.id,
          cost_usd: liveCost,
          updated_at: new Date().toISOString(),
        });

        if (options.autoUpdateSellingPrice) {
          const rule = meta.markup_rule || fallbackRule;
          const nextPrice = computeMarkedUpPrice(liveCost, rule);
          const pkgUpdates: Record<string, unknown> = {
            price_usd: nextPrice,
          };
          if (
            pkg.max_supplier_cost_usd !== null &&
            pkg.max_supplier_cost_usd !== undefined &&
            Number(pkg.max_supplier_cost_usd) < liveCost
          ) {
            pkgUpdates.max_supplier_cost_usd = Math.min(
              Number((liveCost * 1.05).toFixed(4)),
              nextPrice
            );
          }
          await admin.from("product_packages").update(pkgUpdates).eq("id", pkg.id);
          if (Math.abs(nextPrice - sellingPrice) >= 0.0001) {
            priceUpdatedCount++;
          }
          sellingPrice = nextPrice;
        } else if (Math.abs(liveCost - prevCost) >= 0.0001) {
          // cost changed
        }

        updatedCount++;
        if (sellingPrice <= liveCost) {
          lossCount++;
        }
      }
    }
  }

  await writeAdminAuditLog(actor, "sync_bulkepin_prices", "catalog", "bulkepin", {
    total_checked: linked.length,
    updated_count: updatedCount,
    price_updated_count: priceUpdatedCount,
    loss_count: lossCount,
    skipped_count: skippedCount,
    auto_update_selling_price: options.autoUpdateSellingPrice,
  });

  revalidatePath("/");
  revalidatePath("/admin");

  return {
    ok: true,
    updatedCount,
    priceUpdatedCount,
    lossCount,
    skippedCount,
    totalChecked: linked.length,
  };
}
