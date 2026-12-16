"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  CategoryId,
  Currency,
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

      const newOrder: OrderRecord = {
        id: `ADR-${Math.floor(9500 + Math.random() * 480)}`,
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
        id: `TX-${Math.floor(8900 + Math.random() * 900)}`,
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
      }}
    >
      {children}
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
