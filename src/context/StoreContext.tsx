"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  CategoryId,
  Currency,
  BagItem,
  Lang,
  OrderRecord,
  PaymentMethodId,
  Product,
  ProductPackage,
  WalletTransaction,
} from "@/types/store";
import {
  EXCHANGE_RATE_SYP,
  INITIAL_ORDERS,
  INITIAL_TRANSACTIONS,
  MOCK_PLAYER_PROFILES,
  PAYMENT_METHODS,
  PRODUCTS,
} from "@/data/mockData";

interface VerifiedProfile {
  playerId: string;
  name: string;
  level: string;
  server: string;
}

interface PlaceOrderInput {
  product: Product;
  pkg: ProductPackage;
  paymentMethod: PaymentMethodId;
  targetValue?: string;
  verifiedPlayerName?: string;
}

interface StoreContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  toggleCurrency: () => void;
  exchangeRate: number;
  walletBalanceUsd: number;
  orders: OrderRecord[];
  transactions: WalletTransaction[];
  selectedCategory: CategoryId;
  setSelectedCategory: (cat: CategoryId) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  formatPrice: (usd: number) => string;
  formatPriceParts: (usd: number) => { value: string; unit: string };
  verifyPlayerId: (id: string) => Promise<VerifiedProfile>;
  placeOrder: (input: PlaceOrderInput) => OrderRecord;
  topUpWallet: (amountUsd: number, method: PaymentMethodId) => WalletTransaction;
  filteredProducts: Product[];
  showToast: (message: string) => void;
  bag: BagItem[];
  addToBag: (input: Omit<BagItem, "id">) => void;
  updateBagQty: (id: string, delta: number) => void;
  removeFromBag: (id: string) => void;
  clearBag: () => void;
  checkoutBag: (paymentMethod: PaymentMethodId) => OrderRecord[];
}

const StoreContext = createContext<StoreContextValue | null>(null);

function generateVoucherCode(prefix: string): string {
  const seg = () => Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix.slice(0, 4).toUpperCase()}-${seg()}-${seg()}-${seg()}`;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("ar");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [walletBalanceUsd, setWalletBalanceUsd] = useState<number>(248.5);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);
  const [transactions, setTransactions] = useState<WalletTransaction[]>(INITIAL_TRANSACTIONS);
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [bag, setBag] = useState<BagItem[]>([]);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seqRef = useRef(1);

  const showToast = useCallback((message: string) => {
    const id = Date.now();
    setToast({ id, message });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === "ar" ? "en" : "ar"));
  }, []);

  const toggleCurrency = useCallback(() => {
    setCurrency((prev) => (prev === "USD" ? "SYP" : "USD"));
  }, []);

  const formatPriceParts = useCallback(
    (usd: number) => {
      if (currency === "USD") {
        return {
          value: usd.toFixed(2),
          unit: "$",
        };
      }
      const syp = Math.round(usd * EXCHANGE_RATE_SYP);
      return {
        value: syp.toLocaleString("en-US"),
        unit: lang === "ar" ? "ل.س" : "SYP",
      };
    },
    [currency, lang]
  );

  const formatPrice = useCallback(
    (usd: number) => {
      const { value, unit } = formatPriceParts(usd);
      if (currency === "USD") {
        return `$${value}`;
      }
      return `${value} ${unit}`;
    },
    [currency, formatPriceParts]
  );

  const verifyPlayerId = useCallback(async (rawId: string): Promise<VerifiedProfile> => {
    const cleaned = rawId.trim();
    await new Promise((resolve) => setTimeout(resolve, 550));
    if (!cleaned || cleaned.length < 5) {
      throw new Error("INVALID_ID");
    }
    const known = MOCK_PLAYER_PROFILES[cleaned];
    if (known) {
      return { playerId: cleaned, ...known };
    }
    const suffix = cleaned.slice(-3);
    return {
      playerId: cleaned,
      name: `PLAYER_${suffix}`,
      level: "Lv. 58",
      server: "Global / MENA",
    };
  }, []);

  const placeOrder = useCallback(
    ({ product, pkg, paymentMethod, targetValue, verifiedPlayerName }: PlaceOrderInput) => {
      const methodObj = PAYMENT_METHODS.find((m) => m.id === paymentMethod);
      const feeMultiplier = methodObj ? 1 + methodObj.feePercent / 100 : 1;
      const finalUsd = Number((pkg.priceUsd * feeMultiplier).toFixed(2));
      const isManual = methodObj?.mode === "manual";

      const nextSeq = seqRef.current++;
      const newOrder: OrderRecord = {
        id: `ADR-${9500 + nextSeq}`,
        productId: product.id,
        productNameAr: product.nameAr,
        productNameEn: product.nameEn,
        packageLabelAr: pkg.labelAr,
        packageLabelEn: pkg.labelEn,
        priceUsd: finalUsd,
        paymentMethod,
        status: isManual ? "pending_manual" : "completed",
        targetValue: targetValue?.trim() || undefined,
        verifiedPlayerName,
        voucherCode:
          !isManual && product.deliveryType === "auto_code"
            ? generateVoucherCode(product.brandTag)
            : undefined,
        createdAtAr: "الآن",
        createdAtEn: "Just now",
        image: product.image,
      };

      setOrders((prev) => [newOrder, ...prev]);

      if (paymentMethod === "wallet") {
        setWalletBalanceUsd((prev) => Math.max(0, Number((prev - finalUsd).toFixed(2))));
      }

      const newTx: WalletTransaction = {
        id: `TX-${8900 + nextSeq}`,
        type: "purchase",
        titleAr: `طلب ${product.nameAr} (${pkg.labelAr})`,
        titleEn: `Order ${product.nameEn} (${pkg.labelEn})`,
        methodAr: methodObj?.nameAr ?? "رصيد",
        methodEn: methodObj?.nameEn ?? "Balance",
        amountUsd: -finalUsd,
        status: isManual ? "pending" : "completed",
        timeAr: "الآن",
        timeEn: "Just now",
      };
      setTransactions((prev) => [newTx, ...prev]);

      return newOrder;
    },
    []
  );

  const topUpWallet = useCallback((amountUsd: number, method: PaymentMethodId) => {
    const methodObj = PAYMENT_METHODS.find((m) => m.id === method);
    const isManual = methodObj?.mode === "manual";

    if (!isManual) {
      setWalletBalanceUsd((prev) => Number((prev + amountUsd).toFixed(2)));
    }

    const newTx: WalletTransaction = {
      id: `TX-${Math.floor(8900 + Math.random() * 900)}`,
      type: "deposit",
      titleAr: `شحن محفظة أدرين (${methodObj?.nameAr ?? ""})`,
      titleEn: `Wallet Top-Up (${methodObj?.nameEn ?? ""})`,
      methodAr: isManual ? "مراجعة يدوية" : "تأكيد تلقائي",
      methodEn: isManual ? "Manual Review" : "Auto Confirmed",
      amountUsd,
      status: isManual ? "pending" : "completed",
      timeAr: "الآن",
      timeEn: "Just now",
    };

    setTransactions((prev) => [newTx, ...prev]);
    return newTx;
  }, []);

  const addToBag = useCallback(
    (input: Omit<BagItem, "id">) => {
      const cleanTarget = input.targetValue?.trim() || undefined;
      const qtyToAdd = Math.max(1, input.quantity || 1);
      const id = `${input.product.id}::${input.pkg.id}::${cleanTarget ?? ""}`;

      setBag((prev) => {
        const existing = prev.find((item) => item.id === id);
        if (existing) {
          return prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  quantity: Math.min(20, item.quantity + qtyToAdd),
                  verifiedPlayerName:
                    input.verifiedPlayerName || item.verifiedPlayerName,
                }
              : item
          );
        }
        return [
          ...prev,
          {
            id,
            product: input.product,
            pkg: input.pkg,
            quantity: Math.min(20, qtyToAdd),
            targetValue: cleanTarget,
            verifiedPlayerName: input.verifiedPlayerName,
          },
        ];
      });

      showToast(
        lang === "ar"
          ? `تمت إضافة ${input.product.nameAr} للسلة`
          : `Added ${input.product.nameEn} to bag`
      );
    },
    [lang, showToast]
  );

  const updateBagQty = useCallback((id: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((item) =>
          item.id === id
            ? { ...item, quantity: Math.min(20, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromBag = useCallback((id: string) => {
    setBag((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearBag = useCallback(() => {
    setBag([]);
  }, []);

  const checkoutBag = useCallback(
    (paymentMethod: PaymentMethodId): OrderRecord[] => {
      if (bag.length === 0) return [];
      const methodObj = PAYMENT_METHODS.find((m) => m.id === paymentMethod);
      const feeMultiplier = methodObj ? 1 + methodObj.feePercent / 100 : 1;
      const totalDueUsd = bag.reduce(
        (sum, item) =>
          sum + Number((item.pkg.priceUsd * item.quantity * feeMultiplier).toFixed(2)),
        0
      );

      if (paymentMethod === "wallet" && totalDueUsd > walletBalanceUsd) {
        showToast(
          lang === "ar"
            ? "رصيد المحفظة غير كافٍ لإتمام السلة"
            : "Insufficient wallet balance for bag total"
        );
        return [];
      }

      const createdOrders = bag.map((item) => {
        const scaledPkg: ProductPackage =
          item.quantity > 1
            ? {
                ...item.pkg,
                priceUsd: Number((item.pkg.priceUsd * item.quantity).toFixed(2)),
                labelAr: `${item.pkg.labelAr} ×${item.quantity}`,
                labelEn: `${item.pkg.labelEn} ×${item.quantity}`,
              }
            : item.pkg;
        return placeOrder({
          product: item.product,
          pkg: scaledPkg,
          paymentMethod,
          targetValue: item.targetValue,
          verifiedPlayerName: item.verifiedPlayerName,
        });
      });

      setBag([]);
      showToast(
        lang === "ar"
          ? `تم تأكيد ${createdOrders.length} طلبات من السلة`
          : `Confirmed ${createdOrders.length} bag order(s)`
      );
      return createdOrders;
    },
    [bag, lang, placeOrder, showToast, walletBalanceUsd]
  );

  const filteredProducts = PRODUCTS.filter((p) => {
    const matchesCategory = selectedCategory === "all" || p.category === selectedCategory;
    if (!matchesCategory) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.nameAr.toLowerCase().includes(q) ||
      p.nameEn.toLowerCase().includes(q) ||
      p.brandTag.toLowerCase().includes(q) ||
      p.subtitleAr.toLowerCase().includes(q) ||
      p.subtitleEn.toLowerCase().includes(q)
    );
  });

  return (
    <StoreContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        currency,
        setCurrency,
        toggleCurrency,
        exchangeRate: EXCHANGE_RATE_SYP,
        walletBalanceUsd,
        orders,
        transactions,
        selectedCategory,
        setSelectedCategory,
        searchQuery,
        setSearchQuery,
        formatPrice,
        formatPriceParts,
        verifyPlayerId,
        placeOrder,
        topUpWallet,
        filteredProducts,
        showToast,
        bag,
        addToBag,
        updateBagQty,
        removeFromBag,
        clearBag,
        checkoutBag,
      }}
    >
      <MotionConfig reducedMotion="user">
        {children}

        {/* Floating Dark Obsidian Toast with Animated Checkmark */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              dir={lang === "ar" ? "rtl" : "ltr"}
              className="fixed top-16 sm:top-20 inset-x-4 sm:inset-x-auto sm:start-1/2 sm:-translate-x-1/2 z-[70] flex justify-center pointer-events-none"
            >
              <div className="inline-flex items-center gap-2.5 rounded-full border border-emerald-500/35 bg-[#0B0B0F]/96 px-4 py-2 text-xs sm:text-sm font-medium text-white shadow-[0_14px_40px_rgba(0,0,0,0.65)] pointer-events-auto">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="text-emerald-400"
                  >
                    <motion.path
                      d="M3.5 8.5L6.5 11.5L12.5 5"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.26, delay: 0.05 }}
                    />
                  </svg>
                </span>
                <span className="truncate max-w-[260px] sm:max-w-sm">
                  {toast.message}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
