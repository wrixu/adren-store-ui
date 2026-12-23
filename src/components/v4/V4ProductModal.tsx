"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Box,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  LogIn,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";
import {
  getEffectiveUnitPrice,
  getMaxOrderQuantity,
  getVipTierMeta,
} from "@/lib/pricing";
import {
  checkoutItemsAction,
  type PlacedOrderResultItem,
} from "@/lib/actions/store";
import type { StoreProduct } from "@/types/store";
import { V4ObsidianStage } from "./V4BrandArtwork";
import { AnimatedPrice } from "./AnimatedNumber";
import { VoucherKeyStub } from "./VoucherKeyStub";

interface V4ProductModalProps {
  product: StoreProduct | null;
  onClose: () => void;
  onGoToOrders: () => void;
}

export function V4ProductModal({
  product,
  onClose,
  onGoToOrders,
}: V4ProductModalProps) {
  if (!product || product.packages.length === 0) return null;
  return (
    <V4ProductModalInner
      key={product.id}
      product={product}
      onClose={onClose}
      onGoToOrders={onGoToOrders}
    />
  );
}

function V4ProductModalInner({
  product,
  onClose,
  onGoToOrders,
}: {
  product: StoreProduct;
  onClose: () => void;
  onGoToOrders: () => void;
}) {
  const {
    lang,
    user,
    profile,
    walletBalanceUsd,
    addToBag,
    refreshProfile,
    openAuthModal,
    showToast,
  } = useStore();
  const copy = UI_COPY[lang];
  const isAr = lang === "ar";

  const defaultPkg =
    product.packages.find((p) => p.is_popular) || product.packages[0];
  const [selectedPkgId, setSelectedPkgId] = useState<string>(defaultPkg.id);
  const [quantity, setQuantity] = useState<number>(1);
  const [targetInputs, setTargetInputs] = useState<Record<string, string>>({});
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderResultItem | null>(
    null
  );
  const [sharedCopied, setSharedCopied] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `ord_${Date.now()}_${Math.random().toString(36).slice(2)}`
  );

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const selectedPkg =
    product.packages.find((p) => p.id === selectedPkgId) || product.packages[0];
  const stockCount = selectedPkg.available_stock;
  const outOfStock = stockCount <= 0;
  const maxQuantity = getMaxOrderQuantity(product, selectedPkg);

  const effectiveUnitPrice = getEffectiveUnitPrice(selectedPkg, profile);
  const totalUsd = Number((effectiveUnitPrice * quantity).toFixed(4));
  const hasVipDiscount = effectiveUnitPrice < selectedPkg.price_usd;
  const vipMeta = profile ? getVipTierMeta(profile.vip_tier, lang) : null;
  const insufficientWallet = Boolean(user && walletBalanceUsd < totalUsd);

  const validateRequiredFields = (): boolean => {
    for (const field of product.custom_fields) {
      if (field.required) {
        const val = (targetInputs[field.key] || "").trim();
        if (!val) {
          setFieldError(
            isAr
              ? `يرجى إدخال ${field.label_ar}`
              : `Please enter ${field.label_en}`
          );
          return false;
        }
      }
    }
    setFieldError(null);
    return true;
  };

  const handleAddToBag = () => {
    if (outOfStock || stockCount < quantity) return;
    if (!validateRequiredFields()) return;

    addToBag({
      product,
      pkg: selectedPkg,
      quantity,
      targetInputs,
    });
    onClose();
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onClose();
      openAuthModal();
      return;
    }
    if (outOfStock || insufficientWallet || submitting) return;
    if (!validateRequiredFields()) return;

    setSubmitting(true);
    try {
      const res = await checkoutItemsAction(
        [
          {
            packageId: selectedPkg.id,
            quantity,
            targetInputs,
          },
        ],
        idempotencyKey,
        lang
      );

      if (!res.ok) {
        showToast(res.error, "error");
        setIdempotencyKey(
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `ord_${Date.now()}_${Math.random().toString(36).slice(2)}`
        );
        return;
      }

      await refreshProfile();
      if (res.orders[0]) {
        setPlacedOrder(res.orders[0]);
        showToast(
          isAr
            ? `تم تأكيد الطلب #${res.orders[0].order_number}`
            : `Order #${res.orders[0].order_number} confirmed`
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // ignore
    }
    setSharedCopied(true);
    showToast(isAr ? "تم نسخ رابط المتجر" : "Store link copied");
    setTimeout(() => setSharedCopied(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      dir={isAr ? "rtl" : "ltr"}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/80"
      />

      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 18 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="relative z-10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-white/12 bg-[#0B0B0F] text-white max-h-[92dvh] overflow-y-auto shadow-2xl"
      >
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/[0.08]">
          <h3 className="text-sm sm:text-base font-bold truncate">
            {isAr ? product.name_ar : product.name_en}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="p-2 rounded-full bg-white/[0.06] text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {placedOrder ? (
          <div className="p-5 space-y-4">
            <div
              className={`rounded-2xl border p-4 flex items-start gap-3 ${
                placedOrder.status === "rejected"
                  ? "border-rose-500/30 bg-rose-500/10"
                  : "border-emerald-500/30 bg-emerald-500/10"
              }`}
            >
              <div
                className={`p-2 rounded-xl shrink-0 ${
                  placedOrder.status === "rejected"
                    ? "bg-rose-500/20 text-rose-400"
                    : "bg-emerald-500/20 text-emerald-400"
                }`}
              >
                {placedOrder.status === "completed" ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : placedOrder.status === "rejected" ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Clock className="w-5 h-5" />
                )}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-bold text-sm">
                    {placedOrder.status === "rejected"
                      ? isAr
                        ? "تعذر التنفيذ — تم استرداد الرصيد 100%"
                        : "Fulfillment Failed — 100% Refunded"
                      : copy.orderPlacedTitle}
                  </h4>
                  <span
                    dir="ltr"
                    className="font-mono text-[11px] px-2 py-0.5 rounded bg-black/35 text-zinc-200 inline-block"
                  >
                    #{placedOrder.order_number}
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {placedOrder.status === "rejected"
                    ? isAr
                      ? "تم إلغاء الطلب تلقائياً من مزود الخدمة وأُعيد كامل المبلغ فوراً إلى محفظتك."
                      : "The supplier could not fulfill this order; 100% has been refunded to your wallet."
                    : placedOrder.status === "completed"
                      ? copy.orderPlacedAutoBody
                      : copy.orderPlacedPendingBody}
                </p>
              </div>
            </div>

            {Array.isArray(placedOrder.codes) &&
              placedOrder.codes.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] text-zinc-400">
                    {copy.digitalCodeLabel}
                  </p>
                  {placedOrder.codes.map((codeVal, idx) => (
                    <VoucherKeyStub
                      key={`${placedOrder.id}-${idx}`}
                      code={codeVal}
                      lang={lang}
                    />
                  ))}
                </div>
              )}

            <div className="grid grid-cols-2 gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  onClose();
                  onGoToOrders();
                }}
                className="rounded-xl bg-white hover:bg-zinc-200 py-3 px-4 text-xs sm:text-sm font-bold text-[#050507] transition-colors"
              >
                {copy.viewOrders}
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onClose}
                className="rounded-xl border border-white/12 bg-white/[0.05] hover:bg-white/10 py-3 px-4 text-xs sm:text-sm font-semibold transition-colors"
              >
                {copy.close}
              </motion.button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="p-5 space-y-4">
            <V4ObsidianStage
              product={product}
              lang={lang}
              outOfStock={outOfStock}
              overrideCallout={isAr ? selectedPkg.label_ar : selectedPkg.label_en}
              overrideStock={stockCount}
              showcaseMode
            />

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-zinc-200">
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {isAr
                      ? product.delivery_speed_ar
                      : product.delivery_speed_en}
                  </span>
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tabular-nums ${
                    outOfStock
                      ? "border-rose-500/30 bg-rose-500/12 text-rose-300"
                      : "border-emerald-500/30 bg-emerald-500/12 text-emerald-300"
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>
                    {outOfStock
                      ? isAr
                        ? "نفد المخزون"
                        : "Out of stock"
                      : `${stockCount} ${copy.inStock}`}
                  </span>
                </span>
                {hasVipDiscount && vipMeta && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${vipMeta.badgeClass}`}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    {vipMeta.discountText}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] hover:bg-white/10 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors"
              >
                {sharedCopied ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Share2 className="w-3 h-3" />
                )}
                <span>{isAr ? "مشاركة" : "Share"}</span>
              </button>
            </div>

            {product.custom_fields.length > 0 && (
              <div className="space-y-3">
                {product.custom_fields.map((field) => {
                  const isSelect =
                    field.type === "select" &&
                    Array.isArray(field.options) &&
                    field.options.length > 0;
                  return (
                    <div key={field.key} className="space-y-1.5">
                      <label className="text-xs font-medium text-zinc-300 block">
                        {isAr ? field.label_ar : field.label_en}
                        {field.required && (
                          <span className="text-emerald-400 ms-1">*</span>
                        )}
                      </label>
                      {isSelect ? (
                        <select
                          dir="ltr"
                          value={targetInputs[field.key] || ""}
                          onChange={(e) => {
                            setFieldError(null);
                            setTargetInputs((prev) => ({
                              ...prev,
                              [field.key]: e.target.value,
                            }));
                          }}
                          className="w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500 transition-colors"
                        >
                          <option value="">
                            {field.placeholder ||
                              (isAr ? "اختر من القائمة..." : "Select an option...")}
                          </option>
                          {field.options!.map((opt) => {
                            const optValue =
                              typeof opt === "string" ? opt : opt.value;
                            const optLabel =
                              typeof opt === "string" ? opt : opt.label;
                            return (
                              <option key={optValue} value={optValue}>
                                {optLabel}
                              </option>
                            );
                          })}
                        </select>
                      ) : (
                        <input
                          type={field.type === "number" ? "number" : "text"}
                          dir="ltr"
                          value={targetInputs[field.key] || ""}
                          onChange={(e) => {
                            setFieldError(null);
                            setTargetInputs((prev) => ({
                              ...prev,
                              [field.key]: e.target.value,
                            }));
                          }}
                          placeholder={field.placeholder || ""}
                          className="w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-emerald-500 transition-colors"
                        />
                      )}
                    </div>
                  );
                })}
                {fieldError && (
                  <p className="text-[11px] text-rose-400">{fieldError}</p>
                )}
              </div>
            )}

            {product.delivery_type === "digital_code" && (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-semibold text-emerald-300">
                    {copy.autoCodeNoticeTitle}
                  </p>
                  <p className="text-zinc-300 mt-0.5">
                    {copy.autoCodeNoticeBody}
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-300">
                  {copy.selectPackage}
                </span>
                {maxQuantity <= 1 ? (
                  <span className="inline-flex items-center rounded-lg border border-white/10 bg-[#050507] px-2.5 py-1 text-[11px] font-medium text-zinc-400">
                    {isAr ? "1 لكل طلب" : "Max 1"}
                  </span>
                ) : (
                  <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#050507] px-1.5 py-0.5 text-xs">
                    <button
                      type="button"
                      disabled={quantity <= 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-6 h-6 rounded hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed text-zinc-300"
                    >
                      -
                    </button>
                    <span className="px-2 font-mono font-semibold tabular-nums">
                      {Math.min(quantity, maxQuantity)}
                    </span>
                    <button
                      type="button"
                      disabled={quantity >= maxQuantity}
                      onClick={() =>
                        setQuantity((q) => Math.min(maxQuantity, q + 1))
                      }
                      className="w-6 h-6 rounded hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed text-zinc-300"
                    >
                      +
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {product.packages.map((pkg) => {
                  const active = pkg.id === selectedPkg.id;
                  const pkgOos = pkg.available_stock <= 0;
                  const pkgPrice = getEffectiveUnitPrice(pkg, profile);
                  return (
                    <motion.button
                      key={pkg.id}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setSelectedPkgId(pkg.id);
                        setQuantity(1);
                      }}
                      className={`rounded-xl border p-2.5 text-start transition-colors relative ${
                        active
                          ? "border-white bg-white/[0.08]"
                          : "border-white/[0.08] bg-[#050507] hover:border-white/25"
                      }`}
                    >
                      {pkg.is_popular && (
                        <span className="absolute -top-2 end-2 rounded-full bg-emerald-500 text-[#050507] text-[9px] font-bold px-2 py-0.5">
                          {isAr ? "الأكثر طلباً" : "Popular"}
                        </span>
                      )}
                      <span
                        dir={
                          isAr && /[\u0600-\u06FF]/.test(pkg.label_ar)
                            ? "rtl"
                            : "ltr"
                        }
                        className="block text-xs font-semibold truncate"
                      >
                        {isAr ? pkg.label_ar : pkg.label_en}
                      </span>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <AnimatedPrice
                          usd={pkgPrice}
                          className="text-xs font-bold text-white"
                        />
                        <span
                          className={`text-[10px] tabular-nums ${
                            pkgOos ? "text-rose-400" : "text-zinc-400"
                          }`}
                        >
                          {pkgOos
                            ? isAr
                              ? "نفد"
                              : "Out"
                            : pkg.available_stock}
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {user ? (
              <div className="rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-zinc-300">
                  <Wallet className="w-4 h-4 text-emerald-400" />
                  <span>
                    {isAr ? "الدفع من رصيد المحفظة" : "Pay with Wallet Balance"}
                  </span>
                </span>
                <span className="font-bold tabular-nums text-white">
                  <AnimatedPrice usd={walletBalanceUsd} />
                </span>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-zinc-300">
                  {isAr
                    ? "سجّل دخولك لإتمام الشراء الفوري من محفظتك"
                    : "Sign in to complete instant wallet checkout"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openAuthModal();
                  }}
                  className="text-emerald-400 font-semibold hover:underline shrink-0"
                >
                  {isAr ? "دخول" : "Sign In"}
                </button>
              </div>
            )}

            {insufficientWallet && (
              <div className="flex items-center justify-between gap-2 text-xs text-rose-300 bg-rose-500/12 border border-rose-500/25 rounded-xl px-3.5 py-2.5">
                <span>{copy.insufficientWallet}</span>
                <Link
                  href="/wallet"
                  onClick={onClose}
                  className="text-emerald-300 hover:text-emerald-200 font-semibold underline underline-offset-2 shrink-0"
                >
                  {isAr ? "شحن المحفظة" : "Top Up"}
                </Link>
              </div>
            )}

            <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2.5">
              {outOfStock ? (
                <button
                  type="button"
                  disabled
                  className="w-full rounded-xl bg-white/[0.06] text-zinc-500 py-3 text-xs sm:text-sm font-semibold cursor-not-allowed"
                >
                  {isAr ? "نفد المخزون حالياً" : "Currently Out of Stock"}
                </button>
              ) : (
                <>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={handleAddToBag}
                    className="rounded-xl border border-white/14 bg-[#121218] hover:bg-white/[0.09] px-3.5 py-3 text-xs font-semibold text-white transition-colors shrink-0 inline-flex items-center gap-1.5"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{isAr ? "أضف للسلة" : "Add to Bag"}</span>
                  </motion.button>

                  {user ? (
                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.96 }}
                      disabled={insufficientWallet || submitting}
                      className="flex-1 rounded-xl bg-white hover:bg-emerald-400 py-3 px-4 text-xs sm:text-sm font-bold text-[#050507] transition-colors disabled:opacity-45 disabled:pointer-events-none flex items-center justify-between gap-2"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {submitting && (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        )}
                        {copy.confirmOrder}
                      </span>
                      <AnimatedPrice
                        usd={totalUsd}
                        className="font-display font-bold"
                      />
                    </motion.button>
                  ) : (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        onClose();
                        openAuthModal();
                      }}
                      className="flex-1 rounded-xl bg-white hover:bg-emerald-400 py-3 px-4 text-xs sm:text-sm font-bold text-[#050507] transition-colors inline-flex items-center justify-center gap-2"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{isAr ? "دخول للشراء" : "Sign in to Buy"}</span>
                    </motion.button>
                  )}
                </>
              )}
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
