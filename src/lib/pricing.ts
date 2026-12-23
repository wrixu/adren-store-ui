import type {
  Currency,
  Lang,
  StorePackage,
  StoreProduct,
  UserProfile,
  VipTier,
} from "@/types/store";

export function getMaxOrderQuantity(
  product: Pick<StoreProduct, "delivery_type">,
  pkg: Pick<StorePackage, "fulfillment_mode" | "available_stock">
): number {
  const stock = Math.max(0, Number(pkg.available_stock ?? 0));
  if (stock <= 0) return 1;

  if (pkg.fulfillment_mode === "supplier_api") {
    if (product.delivery_type !== "digital_code") {
      return 1;
    }
    return Math.min(10, stock);
  }

  return Math.min(20, stock);
}

export function getEffectiveUnitPrice(
  pkg: Pick<StorePackage, "price_usd" | "silver_price_usd" | "noir_price_usd">,
  profile?: Pick<UserProfile, "vip_tier" | "vip_discount_percent"> | null
): number {
  if (!profile) return Number(pkg.price_usd);

  if (profile.vip_tier === "silver" && pkg.silver_price_usd !== null) {
    return Number(pkg.silver_price_usd);
  }
  if (profile.vip_tier === "emerald_noir" && pkg.noir_price_usd !== null) {
    return Number(pkg.noir_price_usd);
  }

  const tierPct =
    profile.vip_tier === "emerald_noir"
      ? 5
      : profile.vip_tier === "silver"
      ? 2
      : 0;
  const effectivePct = Math.min(50, Math.max(tierPct, Number(profile.vip_discount_percent || 0)));
  if (effectivePct <= 0) return Number(pkg.price_usd);

  return Math.max(
    0.01,
    Number((Number(pkg.price_usd) * (1 - effectivePct / 100)).toFixed(4))
  );
}

export function getVipTierMeta(tier: VipTier, lang: Lang) {
  if (tier === "emerald_noir") {
    return {
      label: lang === "ar" ? "إيميرالد نوار VIP" : "Emerald Noir VIP",
      discountText: lang === "ar" ? "خصم خاص 5%+" : "5%+ VIP Rate",
      badgeClass: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
    };
  }
  if (tier === "silver") {
    return {
      label: lang === "ar" ? "عضوية فضية" : "Silver Member",
      discountText: lang === "ar" ? "خصم 2%" : "2% VIP Rate",
      badgeClass: "border-zinc-300/30 bg-zinc-200/10 text-zinc-200",
    };
  }
  return {
    label: lang === "ar" ? "عضوية أساسية" : "Standard",
    discountText: lang === "ar" ? "السعر القياسي" : "Standard Rate",
    badgeClass: "border-white/15 bg-white/[0.05] text-zinc-300",
  };
}

export function formatMoneyParts(
  usd: number,
  currency: Currency,
  exchangeRate: number,
  lang: Lang
): { value: string; unit: string } {
  if (currency === "USD") {
    return {
      value: Number(usd).toFixed(2),
      unit: "$",
    };
  }
  const syp = Math.round(Number(usd) * Number(exchangeRate || 15200));
  return {
    value: syp.toLocaleString("en-US"),
    unit: lang === "ar" ? "ل.س" : "SYP",
  };
}

export function formatMoneyString(
  usd: number,
  currency: Currency,
  exchangeRate: number,
  lang: Lang
): string {
  const { value, unit } = formatMoneyParts(usd, currency, exchangeRate, lang);
  if (currency === "USD") return `$${value}`;
  return `${value} ${unit}`;
}

export function mapRpcErrorMessage(rawMessage: string, lang: Lang): string {
  const isAr = lang === "ar";
  const msg = rawMessage || "";

  if (msg.includes("INSUFFICIENT_BALANCE")) {
    return isAr
      ? "رصيد المحفظة غير كافٍ — يرجى شحن المحفظة أولاً."
      : "Insufficient wallet balance — please top up first.";
  }
  if (msg.includes("INSUFFICIENT_STOCK")) {
    return isAr
      ? "الكمية المطلوبة غير متوفرة حالياً في المخزون."
      : "Requested quantity exceeds currently available stock.";
  }
  if (msg.includes("MISSING_REQUIRED_INPUT")) {
    return isAr
      ? "يرجى تعبئة جميع الحقول المطلوبة للمنتج."
      : "Please complete all required target input fields.";
  }
  if (msg.includes("ACCOUNT_BANNED") || msg.includes("ACCOUNT_RESTRICTED")) {
    return isAr
      ? "تم تقييد هذا الحساب. تواصل مع الدعم الفني."
      : "Account restricted. Please contact support.";
  }
  if (msg.includes("ADMIN_MFA_SETUP_REQUIRED")) {
    return isAr
      ? "يجب تفعيل التحقق الثنائي 2FA لحساب الأدمن أولاً."
      : "Admin must enroll and verify 2FA TOTP first.";
  }
  if (msg.includes("ADMIN_MFA_REQUIRED")) {
    return isAr
      ? "يجب تفعيل والتحقق من رمز 2FA لحساب الأدمن أولاً."
      : "Admin 2FA verification is required.";
  }
  if (msg.includes("CANNOT_MODIFY_OWN_ROLE") || msg.includes("CANNOT_DEMOTE_SELF")) {
    return isAr
      ? "لا يمكنك تعديل أو سحب صلاحية الأدمن من حسابك الحالي."
      : "You cannot change or revoke your own admin role.";
  }
  if (msg.includes("CANNOT_REMOVE_LAST_ADMIN")) {
    return isAr
      ? "لا يمكن سحب الصلاحية من آخر أدمن نشط في المتجر."
      : "Cannot revoke the last remaining active admin.";
  }
  if (msg.includes("CANNOT_PROMOTE_BANNED_USER")) {
    return isAr
      ? "لا يمكن ترقية حساب محظور إلى شريك أدمن."
      : "Cannot promote a banned account to admin.";
  }
  if (msg.includes("PAYMENT_METHOD_AUTO_ONLY")) {
    return isAr
      ? "هذه الوسيلة تدعم الشحن التلقائي الفوري 24/7 فقط."
      : "This channel uses automated 24/7 verification only.";
  }
  if (msg.includes("AMOUNT_BELOW_MINIMUM")) {
    return isAr
      ? "المبلغ المستلم أقل من الحد الأدنى المسموح لهذه البوابة."
      : "Received amount is below the minimum deposit threshold.";
  }
  if (msg.includes("deposits_unique_method_ref") || msg.includes("duplicate key")) {
    return isAr
      ? "رقم العملية (الحوالة) مُستخدم مسبقاً لنفس وسيلة الدفع."
      : "This transaction reference was already submitted for this method.";
  }
  if (msg.includes("AMOUNT_OUT_OF_RANGE")) {
    return isAr
      ? "المبلغ المدخل خارج الحد الأدنى أو الأعلى المسموح."
      : "Deposit amount is outside allowed min/max limits.";
  }
  if (msg.includes("DEPOSIT_ALREADY_REVIEWED")) {
    return isAr
      ? "تمت مراجعة طلب الإيداع هذا مسبقاً."
      : "This deposit has already been reviewed.";
  }
  if (msg.includes("ORDER_FINALIZED")) {
    return isAr
      ? "الطلب مكتمل أو مرفوض مسبقاً ولا يمكن تغييره."
      : "This order is already finalized.";
  }
  if (msg.includes("REJECTION_REASON_REQUIRED")) {
    return isAr
      ? "يرجى كتابة سبب واضح للرفض (3 أحرف على الأقل)."
      : "A clear rejection reason (at least 3 characters) is required.";
  }
  if (msg.includes("PAYMENT_METHOD_UNAVAILABLE")) {
    return isAr
      ? "وسيلة الدفع المختارة غير مفعّلة حالياً."
      : "Selected payment method is currently disabled.";
  }
  if (msg.includes("UNAUTHORIZED")) {
    return isAr ? "يرجى تسجيل الدخول للمتابعة." : "Please sign in to continue.";
  }

  return isAr
    ? "تعذّر إتمام العملية، يرجى المحاولة مجدداً."
    : "Action failed. Please verify inputs and try again.";
}
