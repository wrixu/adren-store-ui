"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Box,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  Share2,
  ShieldCheck,
  UserCheck,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { OrderRecord, PaymentMethodId, Product } from "@/types/store";
import { PAYMENT_METHODS } from "@/data/mockData";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";
import { V4CollectibleArtwork } from "./V4BrandArtwork";

interface V4ProductModalProps {
  product: Product | null;
  outOfStock?: boolean;
  onClose: () => void;
  onGoToOrders: () => void;
  onOpenAuth: () => void;
}

export function V4ProductModal({
  product,
  outOfStock = false,
  onClose,
  onGoToOrders,
  onOpenAuth,
}: V4ProductModalProps) {
  if (!product) return null;
  return (
    <V4ProductModalInner
      key={`${product.id}-${outOfStock ? "oos" : "in"}`}
      product={product}
      outOfStock={outOfStock}
      onClose={onClose}
      onGoToOrders={onGoToOrders}
      onOpenAuth={onOpenAuth}
    />
  );
}

function V4ProductModalInner({
  product,
  outOfStock,
  onClose,
  onGoToOrders,
  onOpenAuth,
}: {
  product: Product;
  outOfStock: boolean;
  onClose: () => void;
  onGoToOrders: () => void;
  onOpenAuth: () => void;
}) {
  const {
    lang,
    formatPrice,
    walletBalanceUsd,
    verifyPlayerId,
    placeOrder,
  } = useStore();
  const copy = UI_COPY[lang];
  const isAr = lang === "ar";

  const [selectedPkgId, setSelectedPkgId] = useState<string>(
    product.defaultPackageId || product.packages[0].id
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [targetInput, setTargetInput] = useState<string>("");
  const [verifying, setVerifying] = useState(false);
  const [verifiedName, setVerifiedName] = useState<string | null>(null);
  const [verifiedMeta, setVerifiedMeta] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("wallet");
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);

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

  const selectedMethodObj = PAYMENT_METHODS.find((m) => m.id === paymentMethod);
  const feeMultiplier = selectedMethodObj
    ? 1 + selectedMethodObj.feePercent / 100
    : 1;
  const totalUsd = Number(
    (selectedPkg.priceUsd * quantity * feeMultiplier).toFixed(2)
  );
  const insufficientWallet =
    paymentMethod === "wallet" && walletBalanceUsd < totalUsd;

  const needsPlayerId = product.deliveryType === "instant_id";
  const needsUsername = product.deliveryType === "username_gift";
  const isSubmitDisabled =
    outOfStock ||
    insufficientWallet ||
    (needsPlayerId && !targetInput.trim()) ||
    (needsUsername && !targetInput.trim());

  const handleVerify = async () => {
    setVerifyError(null);
    if (!targetInput.trim()) {
      setVerifyError(copy.orderIdError);
      return;
    }
    setVerifying(true);
    try {
      const profile = await verifyPlayerId(targetInput);
      setVerifiedName(profile.name);
      setVerifiedMeta(`${profile.level} · ${profile.server}`);
    } catch {
      setVerifyError(copy.orderIdError);
      setVerifiedName(null);
    } finally {
      setVerifying(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitDisabled) return;
    const order = placeOrder({
      product,
      pkg: {
        ...selectedPkg,
        priceUsd: Number((selectedPkg.priceUsd * quantity).toFixed(2)),
        labelAr:
          quantity > 1 ? `${selectedPkg.labelAr} ×${quantity}` : selectedPkg.labelAr,
        labelEn:
          quantity > 1 ? `${selectedPkg.labelEn} ×${quantity}` : selectedPkg.labelEn,
      },
      paymentMethod,
      targetValue: targetInput,
      verifiedPlayerName: verifiedName || undefined,
    });
    setPlacedOrder(order);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // ignore
    }
    setSharedCopied(true);
    setTimeout(() => setSharedCopied(false), 1600);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1600);
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        dir={isAr ? "rtl" : "ltr"}
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        />

        <motion.div
          role="dialog"
          aria-modal="true"
          initial={{ opacity: 0, y: 26, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="relative z-10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-white/12 bg-[#09101E] text-white max-h-[92dvh] overflow-y-auto shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        >
          {/* Mobile Drag Handle */}
          <div className="flex justify-center pt-2.5 sm:hidden">
            <div className="h-1 w-10 rounded-full bg-white/20" />
          </div>

          {/* Modal Header */}
          <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-white/[0.07]">
            <h3 className="text-sm sm:text-base font-bold truncate">
              {isAr ? product.nameAr : product.nameEn}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.close}
              className="p-2 rounded-full bg-white/[0.05] text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {placedOrder ? (
            <div className="p-5 space-y-4">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
                  {placedOrder.status === "completed" ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Clock className="w-5 h-5" />
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-bold text-sm">{copy.orderPlacedTitle}</h4>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-black/35 text-zinc-200">
                      #{placedOrder.id}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {placedOrder.status === "completed"
                      ? copy.orderPlacedAutoBody
                      : copy.orderPlacedManualBody}
                  </p>
                </div>
              </div>

              {placedOrder.voucherCode && (
                <div className="rounded-2xl border border-white/10 bg-[#050A14] p-4 space-y-2">
                  <p className="text-[11px] text-zinc-400">{copy.digitalCodeLabel}</p>
                  <div className="flex items-center justify-between gap-2">
                    <code
                      dir="ltr"
                      className="font-mono text-sm sm:text-base font-bold text-emerald-400 tracking-wider"
                    >
                      {placedOrder.voucherCode}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(placedOrder.voucherCode!)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-medium hover:bg-white/12 transition-colors"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{copy.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copy.copyCode}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToOrders();
                  }}
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-emerald-500 py-3 px-4 text-xs sm:text-sm font-semibold text-white hover:brightness-110 transition-all"
                >
                  {copy.viewOrders}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-white/12 bg-white/[0.05] hover:bg-white/10 py-3 px-4 text-xs sm:text-sm font-semibold transition-colors"
                >
                  {copy.close}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {/* Collectible Artwork Showcase */}
              <div className="max-w-[270px] mx-auto shadow-[0_18px_45px_rgba(0,0,0,0.45)] rounded-2xl">
                <V4CollectibleArtwork
                  product={product}
                  lang={lang}
                  outOfStock={outOfStock}
                  compact
                />
              </div>

              {/* Status Pills Row */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/12 px-3 py-1 text-[11px] font-semibold text-blue-300">
                    <Zap className="w-3.5 h-3.5 text-blue-400" />
                    <span>
                      {isAr ? "تسليم فوري آلي" : "Instant delivery"}
                    </span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold tabular-nums ${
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
                        : `${selectedPkg.stock} ${copy.inStock}`}
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] hover:bg-white/10 px-3 py-1 text-[11px] font-medium text-zinc-300 transition-colors"
                >
                  {sharedCopied ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Share2 className="w-3 h-3" />
                  )}
                  <span>
                    {sharedCopied
                      ? copy.copied
                      : isAr
                      ? "مشاركة"
                      : "Share"}
                  </span>
                </button>
              </div>

              {/* ABOUT Panel with crisp vertical accent bar */}
              <div className="space-y-1.5">
                <p
                  className={`text-[10px] font-semibold text-zinc-400 ${
                    isAr ? "" : "font-mono uppercase tracking-wider"
                  }`}
                >
                  {isAr ? "تفاصيل البطاقة" : "ABOUT"}
                </p>
                <div className="rounded-xl border border-white/[0.08] border-s-2 border-s-blue-500 bg-[#060B15] p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-white">
                    {isAr ? product.subtitleAr : product.subtitleEn}
                  </p>
                  <ul className="space-y-1 text-[11px] text-zinc-300 list-disc list-inside">
                    <li>
                      {isAr
                        ? "أصلية 100% مع ضمان استبدال فوري في حال أي خلل."
                        : "100% verified source with instant replacement guarantee."}
                    </li>
                    <li>
                      {isAr
                        ? "تسليم مباشر ومؤتمت خلال ثوانٍ في حسابك وسجل الطلبات."
                        : "Automated delivery directly into your order history in seconds."}
                    </li>
                  </ul>
                </div>
              </div>

              {!outOfStock && (
                <>
                  {/* Target Input */}
                  {needsPlayerId && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-zinc-300">
                          {copy.playerIdLabel}
                        </label>
                        {product.samplePlayerId && (
                          <button
                            type="button"
                            onClick={() => {
                              setTargetInput(product.samplePlayerId || "");
                              setVerifyError(null);
                              setVerifiedName(null);
                            }}
                            className="text-[11px] text-blue-400 hover:underline"
                          >
                            {copy.useDemoId}
                          </button>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={targetInput}
                          onChange={(e) => {
                            setTargetInput(e.target.value);
                            setVerifiedName(null);
                            setVerifyError(null);
                          }}
                          placeholder={copy.playerIdPlaceholder}
                          className="flex-1 rounded-xl border border-white/12 bg-[#060B15] px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-blue-500 transition-colors"
                        />
                        <button
                          type="button"
                          onClick={handleVerify}
                          disabled={verifying}
                          className="rounded-xl border border-white/12 bg-white/[0.06] hover:bg-white/12 px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                        >
                          {verifying ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                          )}
                          <span>{verifying ? copy.verifying : copy.verify}</span>
                        </button>
                      </div>
                      {verifyError && (
                        <p className="text-[11px] text-rose-400">{verifyError}</p>
                      )}
                      {verifiedName && (
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-2 font-semibold text-emerald-300">
                            <ShieldCheck className="w-4 h-4 text-emerald-400" />
                            <span>{verifiedName}</span>
                          </span>
                          <span className="font-mono text-[11px] text-emerald-400">
                            {verifiedMeta}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {needsUsername && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-zinc-300">
                        {copy.usernameLabel}
                      </label>
                      <input
                        type="text"
                        value={targetInput}
                        onChange={(e) => setTargetInput(e.target.value)}
                        placeholder={copy.usernamePlaceholder}
                        className="w-full rounded-xl border border-white/12 bg-[#060B15] px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-blue-500 transition-colors"
                      />
                    </div>
                  )}

                  {/* Package Tiers + Quantity Stepper */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-300">
                        {copy.selectPackage}
                      </span>
                      <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#060B15] p-0.5 text-[11px] tabular-nums">
                        {[1, 2, 5].map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => setQuantity(q)}
                            className={`rounded-md px-2 py-0.5 font-mono transition-colors ${
                              quantity === q
                                ? "bg-blue-600 text-white font-semibold"
                                : "text-zinc-400 hover:text-white"
                            }`}
                          >
                            ×{q}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {product.packages.map((pkg) => {
                        const active = pkg.id === selectedPkg.id;
                        return (
                          <button
                            key={pkg.id}
                            type="button"
                            onClick={() => setSelectedPkgId(pkg.id)}
                            className={`rounded-xl border p-2.5 text-start transition-colors ${
                              active
                                ? "border-blue-500 bg-blue-500/15"
                                : "border-white/[0.08] bg-[#060B15] hover:border-white/20"
                            }`}
                          >
                            <span className="block text-xs font-semibold truncate">
                              {isAr ? pkg.labelAr : pkg.labelEn}
                            </span>
                            <span className="block text-xs font-bold tabular-nums text-zinc-200 mt-0.5">
                              {formatPrice(pkg.priceUsd)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Payment Methods */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-zinc-300">
                      {copy.paymentMethodLabel}
                    </span>
                    <div className="space-y-1.5">
                      {PAYMENT_METHODS.map((method) => {
                        const active = paymentMethod === method.id;
                        const isWallet = method.id === "wallet";
                        return (
                          <button
                            key={method.id}
                            type="button"
                            onClick={() => setPaymentMethod(method.id)}
                            className={`w-full rounded-xl border px-3 py-2 flex items-center justify-between text-start text-xs transition-colors ${
                              active
                                ? "border-blue-500 bg-blue-500/15"
                                : "border-white/[0.08] bg-[#060B15] hover:border-white/20"
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              {isWallet && <Wallet className="w-3.5 h-3.5 text-blue-400" />}
                              <span className="font-semibold truncate">
                                {isAr ? method.nameAr : method.nameEn}
                              </span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded ${
                                  method.mode === "auto"
                                    ? "bg-emerald-500/15 text-emerald-300"
                                    : "bg-white/[0.07] text-zinc-300"
                                }`}
                              >
                                {method.mode === "auto" ? copy.auto : copy.manual}
                              </span>
                            </span>
                            <span className="text-[11px] text-zinc-400 tabular-nums shrink-0">
                              {isWallet
                                ? formatPrice(walletBalanceUsd)
                                : method.feePercent > 0
                                ? `+${method.feePercent}%`
                                : ""}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {insufficientWallet && (
                    <p className="text-xs text-rose-300 bg-rose-500/12 border border-rose-500/25 rounded-xl px-3 py-2">
                      {copy.insufficientWallet}
                    </p>
                  )}
                </>
              )}

              {/* Bottom Sticky Actions */}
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
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth();
                      }}
                      className="rounded-xl border border-white/12 bg-white/[0.04] hover:bg-white/[0.09] px-3.5 py-3 text-xs font-semibold text-zinc-200 transition-colors shrink-0"
                    >
                      {isAr ? "الحساب" : "Sign in"}
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitDisabled}
                      className="flex-1 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-500 hover:brightness-110 py-3 px-4 text-xs sm:text-sm font-bold text-white shadow-[0_6px_22px_rgba(37,99,235,0.32)] transition-all active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none flex items-center justify-between gap-2"
                    >
                      <span>{copy.confirmOrder}</span>
                      <span className="font-display tabular-nums">
                        {formatPrice(totalUsd)}
                      </span>
                    </button>
                  </>
                )}
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
