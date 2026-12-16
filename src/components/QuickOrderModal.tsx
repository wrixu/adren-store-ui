"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import {
  OrderRecord,
  PaymentMethodId,
  Product,
  ThemeVersion,
} from "@/types/store";
import { PAYMENT_METHODS } from "@/data/mockData";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";

interface QuickOrderModalProps {
  product: Product | null;
  variant: ThemeVersion;
  initialPackageId?: string;
  initialTargetValue?: string;
  initialVerifiedName?: string;
  onClose: () => void;
  onGoToOrders: () => void;
}

export function QuickOrderModal(props: QuickOrderModalProps) {
  if (!props.product) return null;
  const modalKey = `${props.product.id}-${props.initialPackageId ?? ""}-${
    props.initialTargetValue ?? ""
  }-${props.initialVerifiedName ?? ""}`;

  return <QuickOrderModalInner key={modalKey} {...props} product={props.product} />;
}

function QuickOrderModalInner({
  product,
  variant,
  initialPackageId,
  initialTargetValue,
  initialVerifiedName,
  onClose,
  onGoToOrders,
}: Omit<QuickOrderModalProps, "product"> & { product: Product }) {
  const {
    lang,
    formatPrice,
    walletBalanceUsd,
    verifyPlayerId,
    placeOrder,
  } = useStore();
  const copy = UI_COPY[lang];

  const [selectedPkgId, setSelectedPkgId] = useState<string>(
    initialPackageId || product.defaultPackageId || product.packages[0].id
  );
  const [targetInput, setTargetInput] = useState<string>(
    initialTargetValue || ""
  );
  const [verifying, setVerifying] = useState(false);
  const [verifiedName, setVerifiedName] = useState<string | null>(
    initialVerifiedName || null
  );
  const [verifiedMeta, setVerifiedMeta] = useState<string | null>(
    initialVerifiedName ? "Verified Player" : null
  );
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("wallet");
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const selectedPkg =
    product.packages.find((p) => p.id === selectedPkgId) || product.packages[0];

  const selectedMethodObj = PAYMENT_METHODS.find((m) => m.id === paymentMethod);
  const feeMultiplier = selectedMethodObj ? 1 + selectedMethodObj.feePercent / 100 : 1;
  const totalUsd = Number((selectedPkg.priceUsd * feeMultiplier).toFixed(2));
  const insufficientWallet =
    paymentMethod === "wallet" && walletBalanceUsd < totalUsd;

  const needsPlayerId = product.deliveryType === "instant_id";
  const needsUsername = product.deliveryType === "username_gift";
  const isSubmitDisabled =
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
      pkg: selectedPkg,
      paymentMethod,
      targetValue: targetInput,
      verifiedPlayerName: verifiedName || undefined,
    });
    setPlacedOrder(order);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback ignored in mock prototype
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  // Theme tokens per version
  const surfaceClass =
    variant === "v1"
      ? "bg-[#121821] border-[#1F2937] text-slate-50"
      : variant === "v2"
      ? "bg-[#131316] border-white/10 text-zinc-50"
      : "bg-[#14141A] border-[#272732] text-zinc-50";

  const innerSurfaceClass =
    variant === "v1"
      ? "bg-[#0A0E14] border-[#1F2937]"
      : variant === "v2"
      ? "bg-[#09090B] border-white/[0.08]"
      : "bg-[#0B0B0E] border-[#272732]";

  const primaryBtnClass =
    variant === "v1"
      ? "bg-emerald-500 hover:bg-emerald-400 text-[#052E1C] font-semibold"
      : variant === "v2"
      ? "bg-white hover:bg-zinc-200 text-[#09090B] font-semibold"
      : "bg-rose-600 hover:bg-rose-500 text-white font-semibold";

  const activeSelectionClass =
    variant === "v1"
      ? "border-emerald-500 bg-emerald-500/10"
      : variant === "v2"
      ? "border-white bg-white/[0.08]"
      : "border-rose-500 bg-rose-500/10";

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        dir={lang === "ar" ? "rtl" : "ltr"}
      >
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        />

        {/* Sheet / Dialog */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className={`relative z-10 w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border ${surfaceClass} max-h-[90dvh] overflow-y-auto shadow-2xl`}
        >
          {/* Mobile drag handle */}
          <div className="flex justify-center pt-2.5 sm:hidden">
            <div className="h-1 w-10 rounded-full bg-white/15" />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-white/[0.06]">
            <div className="flex items-center gap-3 min-w-0">
              <Image
                src={product.image}
                alt={lang === "ar" ? product.nameAr : product.nameEn}
                width={44}
                height={44}
                className="w-11 h-11 rounded-xl shrink-0 border border-white/10"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-zinc-400 tracking-wide">
                  {product.brandTag}
                </p>
                <h3 className="text-sm sm:text-base font-semibold truncate">
                  {lang === "ar" ? product.nameAr : product.nameEn}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.close}
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {placedOrder ? (
            /* Confirmation View */
            <div className="p-5 space-y-4">
              <div
                className={`rounded-xl border p-4 flex items-start gap-3 ${innerSurfaceClass}`}
              >
                <div
                  className={`p-2 rounded-lg shrink-0 ${
                    placedOrder.status === "completed"
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-zinc-500/15 text-zinc-300"
                  }`}
                >
                  {placedOrder.status === "completed" ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Clock className="w-5 h-5" />
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-semibold text-sm">{copy.orderPlacedTitle}</h4>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white/[0.06] text-zinc-300">
                      #{placedOrder.id}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {placedOrder.status === "completed"
                      ? copy.orderPlacedAutoBody
                      : copy.orderPlacedManualBody}
                  </p>
                </div>
              </div>

              {placedOrder.voucherCode && (
                <div className={`rounded-xl border p-4 space-y-2 ${innerSurfaceClass}`}>
                  <p className="text-[11px] font-medium text-zinc-400">
                    {copy.digitalCodeLabel}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <code className="font-mono text-sm sm:text-base font-semibold text-emerald-400 tracking-wider">
                      {placedOrder.voucherCode}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(placedOrder.voucherCode!)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium hover:bg-white/10 transition-colors"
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

              <div className={`rounded-xl border p-3.5 text-xs space-y-2 ${innerSurfaceClass}`}>
                <div className="flex justify-between">
                  <span className="text-zinc-400">{copy.selectPackage}</span>
                  <span className="font-medium">
                    {lang === "ar"
                      ? placedOrder.packageLabelAr
                      : placedOrder.packageLabelEn}
                  </span>
                </div>
                {placedOrder.targetValue && (
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Target</span>
                    <span className="font-mono">
                      {placedOrder.targetValue}
                      {placedOrder.verifiedPlayerName
                        ? ` (${placedOrder.verifiedPlayerName})`
                        : ""}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-white/[0.06] pt-2">
                  <span className="text-zinc-400">{copy.totalLabel}</span>
                  <span className="font-semibold tabular-nums">
                    {formatPrice(placedOrder.priceUsd)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToOrders();
                  }}
                  className={`rounded-xl py-2.5 px-4 text-xs sm:text-sm transition-colors ${primaryBtnClass}`}
                >
                  {copy.viewOrders}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] py-2.5 px-4 text-xs sm:text-sm font-medium transition-colors"
                >
                  {copy.close}
                </button>
              </div>
            </div>
          ) : (
            /* Order Form View */
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {/* Target / Delivery Info */}
              {needsPlayerId && (
                <div className="space-y-2">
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
                        className="text-[11px] text-zinc-400 hover:text-white underline underline-offset-4 transition-colors"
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
                      className={`flex-1 rounded-xl border px-3.5 py-2.5 text-sm font-mono outline-none transition-colors ${innerSurfaceClass} focus:border-white/30`}
                    />
                    <button
                      type="button"
                      onClick={handleVerify}
                      disabled={verifying}
                      className={`rounded-xl px-4 py-2.5 text-xs font-semibold shrink-0 inline-flex items-center gap-1.5 border border-white/10 bg-white/[0.06] hover:bg-white/10 transition-colors disabled:opacity-60`}
                    >
                      {verifying ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>{copy.verifying}</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>{copy.verify}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {verifyError && (
                    <p className="text-[11px] text-rose-400">{verifyError}</p>
                  )}

                  {verifiedName && (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs">
                      <span className="flex items-center gap-2 font-medium text-emerald-300">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>{verifiedName}</span>
                      </span>
                      <span className="text-[11px] text-emerald-400/90 font-mono">
                        {verifiedMeta || copy.verifiedBadge}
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
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-mono outline-none transition-colors ${innerSurfaceClass} focus:border-white/30`}
                  />
                </div>
              )}

              {!needsPlayerId && !needsUsername && (
                <div
                  className={`rounded-xl border p-3 flex items-start gap-2.5 ${innerSurfaceClass}`}
                >
                  <Zap className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-zinc-100">
                      {copy.autoCodeNoticeTitle}
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {copy.autoCodeNoticeBody}
                    </p>
                  </div>
                </div>
              )}

              {/* Package Selector */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-zinc-300">
                  {copy.selectPackage}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {product.packages.map((pkg) => {
                    const isSelected = pkg.id === selectedPkg.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedPkgId(pkg.id)}
                        className={`rounded-xl border p-2.5 text-start transition-all ${
                          isSelected
                            ? activeSelectionClass
                            : `${innerSurfaceClass} hover:border-white/20`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold truncate">
                            {lang === "ar" ? pkg.labelAr : pkg.labelEn}
                          </span>
                          {pkg.popular && (
                            <Sparkles className="w-3 h-3 text-zinc-400 shrink-0" />
                          )}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px]">
                          <span className="font-semibold tabular-nums text-zinc-100">
                            {formatPrice(pkg.priceUsd)}
                          </span>
                          <span className="text-zinc-500 tabular-nums">
                            {pkg.stock} {copy.inStock}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment Methods */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-zinc-300">
                  {copy.paymentMethodLabel}
                </span>
                <div className="space-y-1.5">
                  {PAYMENT_METHODS.map((method) => {
                    const isSelected = paymentMethod === method.id;
                    const isWallet = method.id === "wallet";
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentMethod(method.id)}
                        className={`w-full rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 text-start transition-all ${
                          isSelected
                            ? activeSelectionClass
                            : `${innerSurfaceClass} hover:border-white/20`
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            {isWallet && <Wallet className="w-3.5 h-3.5 text-zinc-300" />}
                            <span className="text-xs font-semibold">
                              {lang === "ar" ? method.nameAr : method.nameEn}
                            </span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                                method.mode === "auto"
                                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                  : "bg-zinc-500/10 text-zinc-300 border border-white/10"
                              }`}
                            >
                              {method.mode === "auto" ? copy.auto : copy.manual}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-0.5 truncate">
                            {isWallet
                              ? `${lang === "ar" ? "المتاح:" : "Available:"} ${formatPrice(
                                  walletBalanceUsd
                                )}`
                              : lang === "ar"
                              ? method.subtitleAr
                              : method.subtitleEn}
                          </p>
                        </div>
                        {method.feePercent > 0 && (
                          <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                            +{method.feePercent}%
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {insufficientWallet && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
                  {copy.insufficientWallet}
                </p>
              )}

              {/* Footer Submit */}
              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-3">
                <div>
                  <span className="block text-[11px] text-zinc-400">
                    {copy.totalLabel}
                  </span>
                  <span className="text-lg font-bold tabular-nums">
                    {formatPrice(totalUsd)}
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitDisabled}
                  className={`flex-1 max-w-[230px] rounded-xl py-3 px-4 text-xs sm:text-sm transition-all active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none ${primaryBtnClass}`}
                >
                  {copy.confirmOrder}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
