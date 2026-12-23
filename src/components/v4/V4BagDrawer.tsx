"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  LogIn,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { getEffectiveUnitPrice, getMaxOrderQuantity } from "@/lib/pricing";
import {
  checkoutItemsAction,
  type PlacedOrderResultItem,
} from "@/lib/actions/store";
import { AnimatedPrice } from "@/components/v4/AnimatedNumber";
import { V4BrandEmblem } from "@/components/v4/V4BrandArtwork";
import { VoucherKeyStub } from "@/components/v4/VoucherKeyStub";

interface V4BagDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenOrders?: () => void;
}

export function V4BagDrawer({
  open,
  onClose,
  onOpenOrders,
}: V4BagDrawerProps) {
  const {
    lang,
    user,
    profile,
    bag,
    updateBagQty,
    removeFromBag,
    clearBag,
    walletBalanceUsd,
    refreshProfile,
    openAuthModal,
    showToast,
  } = useStore();

  const isAr = lang === "ar";
  const [submitting, setSubmitting] = useState(false);
  const [completedOrders, setCompletedOrders] = useState<
    PlacedOrderResultItem[] | null
  >(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `bag_${Date.now()}_${Math.random().toString(36).slice(2)}`
  );

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const handleClose = () => {
    setCompletedOrders(null);
    onClose();
  };

  const totalCount = bag.reduce((sum, item) => sum + item.quantity, 0);
  const totalDueUsd = bag.reduce((sum, item) => {
    const unit = getEffectiveUnitPrice(item.pkg, profile);
    return sum + Number((unit * item.quantity).toFixed(4));
  }, 0);
  const insufficientWallet = Boolean(user && totalDueUsd > walletBalanceUsd);

  const handleCheckout = async () => {
    if (!user) {
      handleClose();
      openAuthModal();
      return;
    }
    if (bag.length === 0 || insufficientWallet || submitting) return;

    setSubmitting(true);
    try {
      const payload = bag.map((item) => ({
        packageId: item.pkg.id,
        quantity: item.quantity,
        targetInputs: item.targetInputs,
      }));
      const res = await checkoutItemsAction(payload, idempotencyKey, lang);
      if (!res.ok) {
        showToast(res.error, "error");
        setIdempotencyKey(
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `bag_${Date.now()}_${Math.random().toString(36).slice(2)}`
        );
        return;
      }

      clearBag();
      await refreshProfile();
      setCompletedOrders(res.orders);
      showToast(
        isAr
          ? `تم تنفيذ ${res.orders.length} طلبات بنجاح`
          : `Confirmed ${res.orders.length} order(s)`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end"
          dir={isAr ? "rtl" : "ltr"}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/80"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={isAr ? "سلة الطلبات" : "Order Bag"}
            initial={{ opacity: 0, y: 28, x: 0 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full sm:w-[420px] max-h-[90dvh] sm:max-h-dvh sm:h-full rounded-t-3xl sm:rounded-none sm:border-s border-t sm:border-t-0 border-white/12 bg-[#0B0B0F] text-white flex flex-col shadow-2xl"
          >
            <div className="flex justify-center pt-2.5 sm:hidden shrink-0">
              <div className="h-1 w-10 rounded-full bg-white/20" />
            </div>

            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-400 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold leading-tight truncate">
                    {isAr ? "سلة الطلبات" : "Order Bag"}
                  </h2>
                  <p className="text-[11px] text-zinc-400 tabular-nums">
                    {completedOrders
                      ? isAr
                        ? `تم تنفيذ ${completedOrders.length} طلبات`
                        : `${completedOrders.length} order(s) placed`
                      : isAr
                      ? `${totalCount} ${totalCount === 1 ? "منتج" : "منتجات"} جاهزة للتنفيذ`
                      : `${totalCount} item${totalCount === 1 ? "" : "s"} ready`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!completedOrders && bag.length > 0 && (
                  <button
                    type="button"
                    onClick={clearBag}
                    className="rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] px-2.5 py-1.5 text-[11px] text-zinc-300 transition-colors"
                  >
                    {isAr ? "تفريغ" : "Clear"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label={isAr ? "إغلاق" : "Close"}
                  className="p-2 rounded-full bg-white/[0.06] text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {completedOrders ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm font-bold text-white">
                        {isAr ? "تم تنفيذ طلبات السلة" : "Bag Checkout Complete"}
                      </h3>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {isAr
                          ? "تم تسجيل الطلبات وخصم الرصيد ذرياً وتسليم الأكواد الجاهزة فوراً."
                          : "All orders processed atomically and digital keys issued below."}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {completedOrders.map((order) => (
                      <div
                        key={order.id}
                        className="rounded-2xl border border-white/10 bg-[#050507] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                dir="ltr"
                                className="font-mono text-[10px] text-zinc-400 inline-block"
                              >
                                #{order.order_number}
                              </span>
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                  order.status === "completed"
                                    ? "bg-emerald-500/15 text-emerald-300"
                                    : order.status === "rejected"
                                      ? "bg-rose-500/15 text-rose-300"
                                      : "bg-white/10 text-zinc-300"
                                }`}
                              >
                                {order.status === "completed"
                                  ? isAr
                                    ? "مكتمل"
                                    : "Completed"
                                  : order.status === "rejected"
                                    ? isAr
                                      ? "مسترد 100%"
                                      : "Refunded"
                                    : isAr
                                      ? "قيد التنفيذ"
                                      : "Processing"}
                              </span>
                            </div>
                            <h4 className="text-xs font-semibold line-clamp-2 leading-snug">
                              {isAr
                                ? order.product_name_ar
                                : order.product_name_en}
                            </h4>
                            <p className="text-[11px] text-zinc-400">
                              {isAr
                                ? order.package_label_ar
                                : order.package_label_en}
                            </p>
                          </div>
                          <span className="text-xs font-bold tabular-nums text-emerald-400 shrink-0">
                            <AnimatedPrice usd={order.total_price_usd} />
                          </span>
                        </div>

                        {Array.isArray(order.codes) &&
                          order.codes.map((codeVal, idx) => (
                            <VoucherKeyStub
                              key={`${order.id}-code-${idx}`}
                              code={codeVal}
                              lang={lang}
                              compact
                            />
                          ))}
                      </div>
                    ))}
                  </div>
                </div>
              ) : bag.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-2xl border border-white/10 bg-[#0E0E14] flex items-center justify-center text-zinc-500">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white">
                      {isAr ? "السلة فارغة حالياً" : "Your bag is empty"}
                    </h3>
                    <p className="text-xs text-zinc-400 max-w-[260px] mx-auto leading-relaxed">
                      {isAr
                        ? "أضف باقات متعددة للدفع بضغطة واحدة، أو استخدم الشراء الفوري من أي بطاقة."
                        : "Add multiple items for single batch checkout, or use 1-tap instant buy on any card."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white text-black px-4 py-2 text-xs font-bold hover:bg-zinc-200 transition-colors"
                  >
                    {isAr ? "تصفح المنتجات" : "Browse Catalog"}
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {bag.map((item) => {
                    const unitUsd = getEffectiveUnitPrice(item.pkg, profile);
                    const lineUsd = Number((unitUsd * item.quantity).toFixed(4));
                    const targetPreview = Object.values(
                      item.targetInputs || {}
                    )
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-white/10 bg-[#0E0E14] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="w-10 h-10 rounded-xl border border-white/10 bg-[#060609] flex items-center justify-center shrink-0">
                              <V4BrandEmblem
                                productSlug={item.product.slug}
                                imageUrl={item.product.image_url}
                                size={22}
                              />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-xs sm:text-sm font-semibold line-clamp-2 leading-snug text-white">
                                {isAr
                                  ? item.product.name_ar
                                  : item.product.name_en}
                              </h3>
                              <p className="text-[11px] text-zinc-400 mt-0.5">
                                {isAr ? item.pkg.label_ar : item.pkg.label_en}
                              </p>
                              {targetPreview && (
                                <p
                                  dir="ltr"
                                  className="font-mono text-[10px] text-emerald-400 mt-1 truncate [unicode-bidi:isolate]"
                                >
                                  {targetPreview}
                                </p>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromBag(item.id)}
                            aria-label={isAr ? "إزالة من السلة" : "Remove item"}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-white/[0.07]">
                          <div className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#060609] p-0.5">
                            <button
                              type="button"
                              onClick={() => updateBagQty(item.id, -1)}
                              aria-label={
                                isAr ? "إنقاص الكمية" : "Decrease quantity"
                              }
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-300 hover:bg-white/10 transition-colors"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-6 text-center text-xs font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={
                                item.quantity >=
                                getMaxOrderQuantity(item.product, item.pkg)
                              }
                              onClick={() => updateBagQty(item.id, 1)}
                              aria-label={
                                isAr ? "زيادة الكمية" : "Increase quantity"
                              }
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-300 hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="text-xs sm:text-sm font-bold tabular-nums text-white">
                            <AnimatedPrice usd={lineUsd} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {(completedOrders || bag.length > 0) && (
              <div className="px-5 py-4 border-t border-white/10 bg-[#07070A] space-y-3 shrink-0">
                {completedOrders ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {onOpenOrders && (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => {
                          handleClose();
                          onOpenOrders();
                        }}
                        className="rounded-xl bg-emerald-500 text-black px-3 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-emerald-400 transition-colors"
                      >
                        <span>{isAr ? "سجل الطلبات" : "View Orders"}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </motion.button>
                    )}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={handleClose}
                      className={`rounded-xl border border-white/12 bg-white/[0.05] text-white px-3 py-2.5 text-xs font-semibold hover:bg-white/[0.1] transition-colors ${
                        onOpenOrders ? "" : "col-span-2"
                      }`}
                    >
                      {isAr ? "متابعة التسوق" : "Continue"}
                    </motion.button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                        <span>
                          {user
                            ? isAr
                              ? "رصيد المحفظة"
                              : "Wallet Balance"
                            : isAr
                            ? "الدفع عبر المحفظة"
                            : "Wallet Checkout"}
                        </span>
                      </span>
                      {user && (
                        <span className="font-semibold text-white tabular-nums">
                          <AnimatedPrice usd={walletBalanceUsd} />
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-zinc-300 text-xs font-semibold">
                        {isAr ? "الإجمالي المستحق" : "Total Due"}
                      </span>
                      <span className="text-base font-extrabold tabular-nums text-white">
                        <AnimatedPrice usd={totalDueUsd} />
                      </span>
                    </div>

                    {insufficientWallet && (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-rose-400 font-medium">
                        <span>
                          {isAr
                            ? "رصيد المحفظة غير كافٍ"
                            : "Insufficient wallet balance"}
                        </span>
                        <Link
                          href="/wallet"
                          onClick={handleClose}
                          className="text-emerald-300 underline"
                        >
                          {isAr ? "شحن المحفظة" : "Top Up"}
                        </Link>
                      </div>
                    )}

                    {user ? (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        disabled={insufficientWallet || submitting}
                        onClick={handleCheckout}
                        className="w-full rounded-xl bg-emerald-500 text-black font-bold py-3 text-xs sm:text-sm inline-flex items-center justify-center gap-2 hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        {submitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <ShieldCheck className="w-4 h-4" />
                        )}
                        <span>
                          {isAr
                            ? `إتمام طلبات السلة (${totalCount})`
                            : `Checkout Bag (${totalCount})`}
                        </span>
                      </motion.button>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          handleClose();
                          openAuthModal();
                        }}
                        className="w-full rounded-xl bg-white text-black font-bold py-3 text-xs sm:text-sm inline-flex items-center justify-center gap-2 hover:bg-emerald-400 transition-colors"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>
                          {isAr ? "سجّل الدخول للدفع" : "Sign in to Checkout"}
                        </span>
                      </motion.button>
                    )}
                  </>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
