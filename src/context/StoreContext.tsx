"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import {
  formatMoneyParts,
  formatMoneyString,
  getMaxOrderQuantity,
} from "@/lib/pricing";
import type {
  BagItem,
  CategoryIdOrSlug,
  Currency,
  Lang,
  StoreSettings,
  UserProfile,
} from "@/types/store";

export type ToastVariant = "success" | "error";

interface StoreContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  toggleCurrency: () => void;
  settings: StoreSettings;
  exchangeRate: number;
  user: User | null;
  profile: UserProfile | null;
  walletBalanceUsd: number;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  selectedCategory: CategoryIdOrSlug;
  setSelectedCategory: (cat: CategoryIdOrSlug) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  formatPrice: (usd: number) => string;
  formatPriceParts: (usd: number) => { value: string; unit: string };
  showToast: (message: string, variant?: ToastVariant) => void;
  bag: BagItem[];
  addToBag: (input: Omit<BagItem, "id">) => void;
  updateBagQty: (id: string, delta: number) => void;
  removeFromBag: (id: string) => void;
  clearBag: () => void;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  bagDrawerOpen: boolean;
  openBagDrawer: () => void;
  closeBagDrawer: () => void;
}

declare module "@/types/store" {
  export type CategoryIdOrSlug = string;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const BAG_STORAGE_KEY = "adren_bag_v2";

export function StoreProvider({
  children,
  initialSettings = DEFAULT_STORE_SETTINGS,
  initialUser = null,
  initialProfile = null,
  initialLang = "ar",
}: {
  children: React.ReactNode;
  initialSettings?: StoreSettings;
  initialUser?: User | null;
  initialProfile?: UserProfile | null;
  initialLang?: Lang;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [lang, setLangState] = useState<Lang>(initialLang);
  const [currency, setCurrency] = useState<Currency>("USD");
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [user, setUser] = useState<User | null>(initialUser);
  const [profile, setProfile] = useState<UserProfile | null>(initialProfile);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [bag, setBag] = useState<BagItem[]>([]);
  const [bagHydrated, setBagHydrated] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [bagDrawerOpen, setBagDrawerOpen] = useState(false);
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    variant: ToastVariant;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync SSR props cleanly when Next router.refresh() updates profile/settings
  useEffect(() => {
    const timer = setTimeout(() => {
      setSettings(initialSettings);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialSettings]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setUser(initialUser);
      setProfile(initialProfile);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialUser, initialProfile]);

  // Hydrate persisted bag safely after mount
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(BAG_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setBag(parsed);
        }
      } catch {
        // ignore invalid local storage
      } finally {
        setBagHydrated(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!bagHydrated) return;
    try {
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // ignore storage quota
    }
  }, [bag, bagHydrated]);

  const setLang = useCallback((nextLang: Lang) => {
    setLangState(nextLang);
    try {
      document.cookie = `adren_lang=${nextLang}; path=/; max-age=31536000; SameSite=Lax`;
      localStorage.setItem("adren_lang", nextLang);
    } catch {
      // ignore
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "ar" ? "en" : "ar");
  }, [lang, setLang]);

  const toggleCurrency = useCallback(() => {
    setCurrency((prev) => (prev === "USD" ? "SYP" : "USD"));
  }, []);

  useEffect(() => {
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [lang]);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "success") => {
      const id = Date.now();
      setToast({ id, message, variant });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3200);
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    const {
      data: { user: activeUser },
    } = await supabase.auth.getUser();

    if (!activeUser) {
      setUser(null);
      setProfile(null);
      return;
    }
    setUser(activeUser);

    const { data: prof } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", activeUser.id)
      .maybeSingle();

    if (prof) {
      setProfile({
        id: prof.id,
        email: prof.email,
        full_name: prof.full_name ?? "",
        telegram_username: prof.telegram_username ?? "",
        avatar_url: prof.avatar_url ?? "",
        role: prof.role === "admin" ? "admin" : "customer",
        vip_tier: prof.vip_tier ?? "standard",
        vip_discount_percent: Number(prof.vip_discount_percent ?? 0),
        balance_usd: Number(prof.balance_usd ?? 0),
        total_spent_usd: Number(prof.total_spent_usd ?? 0),
        orders_count: Number(prof.orders_count ?? 0),
        is_banned: Boolean(prof.is_banned),
        created_at: prof.created_at,
      });
    }
  }, [supabase]);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event) => {
      if (
        event === "SIGNED_IN" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        await refreshProfile();
        router.refresh();
      } else if (event === "SIGNED_OUT") {
        setUser(null);
        setProfile(null);
        router.refresh();
      }
    });
    return () => subscription.unsubscribe();
  }, [supabase, refreshProfile, router]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    showToast(lang === "ar" ? "تم تسجيل الخروج بنجاح" : "Signed out cleanly");
    router.push("/");
    router.refresh();
  }, [lang, router, showToast, supabase]);

  const exchangeRate = settings.usd_to_syp_rate || 15200;

  const formatPriceParts = useCallback(
    (usd: number) => formatMoneyParts(usd, currency, exchangeRate, lang),
    [currency, exchangeRate, lang]
  );

  const formatPrice = useCallback(
    (usd: number) => formatMoneyString(usd, currency, exchangeRate, lang),
    [currency, exchangeRate, lang]
  );

  const addToBag = useCallback(
    (input: Omit<BagItem, "id">) => {
      const normalizedTargets: Record<string, string> = {};
      Object.entries(input.targetInputs || {})
        .sort(([a], [b]) => a.localeCompare(b))
        .forEach(([k, v]) => {
          if (v?.trim()) normalizedTargets[k] = v.trim();
        });
      const id = `${input.product.id}::${input.pkg.id}::${JSON.stringify(
        normalizedTargets
      )}`;
      const maxQty = getMaxOrderQuantity(input.product, input.pkg);
      const qtyToAdd = Math.max(1, Math.min(maxQty, input.quantity || 1));

      setBag((prev) => {
        const existing = prev.find((item) => item.id === id);
        if (existing) {
          return prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  quantity: Math.min(maxQty, item.quantity + qtyToAdd),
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
            quantity: qtyToAdd,
            targetInputs: normalizedTargets,
          },
        ];
      });

      showToast(
        lang === "ar"
          ? `تمت إضافة ${input.product.name_ar} للسلة`
          : `Added ${input.product.name_en} to bag`
      );
    },
    [lang, showToast]
  );

  const updateBagQty = useCallback((id: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const maxQty = getMaxOrderQuantity(item.product, item.pkg);
          return { ...item, quantity: Math.min(maxQty, item.quantity + delta) };
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromBag = useCallback((id: string) => {
    setBag((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearBag = useCallback(() => {
    setBag([]);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <StoreContext.Provider
        value={{
          lang,
          setLang,
          toggleLang,
          currency,
          setCurrency,
          toggleCurrency,
          settings,
          exchangeRate,
          user,
          profile,
          walletBalanceUsd: profile?.balance_usd ?? 0,
          refreshProfile,
          signOut,
          selectedCategory,
          setSelectedCategory,
          searchQuery,
          setSearchQuery,
          formatPrice,
          formatPriceParts,
          showToast,
          bag,
          addToBag,
          updateBagQty,
          removeFromBag,
          clearBag,
          authModalOpen,
          openAuthModal: () => setAuthModalOpen(true),
          closeAuthModal: () => setAuthModalOpen(false),
          bagDrawerOpen,
          openBagDrawer: () => setBagDrawerOpen(true),
          closeBagDrawer: () => setBagDrawerOpen(false),
        }}
      >
        {children}

        <div
          aria-live="polite"
          className="fixed top-4 inset-x-0 z-[100] pointer-events-none flex justify-center px-4"
        >
          <AnimatePresence>
            {toast && (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: -14, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.96 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={`pointer-events-auto inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold text-white shadow-[0_12px_36px_rgba(0,0,0,0.65)] ${
                  toast.variant === "error"
                    ? "border-rose-500/40 bg-[#140A0D]"
                    : "border-emerald-500/35 bg-[#0B0D12]"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                    toast.variant === "error"
                      ? "bg-rose-500/20 text-rose-400"
                      : "bg-emerald-500/20 text-emerald-400"
                  }`}
                >
                  {toast.variant === "error" ? (
                    <AlertCircle className="w-3.5 h-3.5" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                </span>
                <span>{toast.message}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </StoreContext.Provider>
    </MotionConfig>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
