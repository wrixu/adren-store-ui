"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Search, Sparkles, X, Zap } from "lucide-react";
import {
  adminFetchBulkEpinOffersAction,
  adminSearchBulkEpinCatalogAction,
} from "@/lib/actions/admin";
import type {
  BulkEpinCatalogKind,
  BulkEpinOrderKind,
  SupplierCatalogEntry,
  SupplierMetaConfig,
  SupplierOfferOption,
} from "@/lib/suppliers/types";
import type { Lang } from "@/types/store";

const KIND_OPTIONS: Array<{
  id: BulkEpinOrderKind;
  labelAr: string;
  labelEn: string;
  directOffers?: boolean;
}> = [
  { id: "topups", labelAr: "شحن ألعاب ID", labelEn: "Direct Top-Ups" },
  { id: "giftcards", labelAr: "بطاقات رقمية", labelEn: "Gift Cards" },
  { id: "gamekeys", labelAr: "مفاتيح ألعاب PC", labelEn: "Game Keys" },
  { id: "telegram-stars", labelAr: "نجوم تيليجرام", labelEn: "TG Stars", directOffers: true },
  { id: "telegram-premium", labelAr: "تيليجرام بريميوم", labelEn: "TG Premium", directOffers: true },
  { id: "steam-topup", labelAr: "شحن محفظة Steam", labelEn: "Steam Top-Up", directOffers: true },
  { id: "steam-gift", labelAr: "هدايا ألعاب Steam", labelEn: "Steam Gifts" },
  { id: "manual", labelAr: "خدمات خاصة", labelEn: "Manual Services" },
];

export interface PickedBulkEpinOffer {
  supplierProductId: string;
  supplierMeta: SupplierMetaConfig;
  offerName: string;
  costUsd: number;
}

export function BulkEpinCatalogPickerModal({
  open,
  lang,
  onClose,
  onSelectOffer,
  defaultSearch = "",
  defaultKind = "topups",
}: {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  onSelectOffer: (picked: PickedBulkEpinOffer) => void;
  defaultSearch?: string;
  defaultKind?: BulkEpinOrderKind;
}) {
  const isAr = lang === "ar";
  const [kind, setKind] = useState<BulkEpinOrderKind>(defaultKind);
  const [search, setSearch] = useState(defaultSearch);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [catalogItems, setCatalogItems] = useState<SupplierCatalogEntry[]>([]);
  const [selectedEntry, setSelectedEntry] = useState<SupplierCatalogEntry | null>(null);
  const [offers, setOffers] = useState<SupplierOfferOption[]>([]);
  const [offerNote, setOfferNote] = useState<string | null>(null);

  const activeKindMeta = KIND_OPTIONS.find((k) => k.id === kind);

  const loadCatalog = async (targetKind: BulkEpinOrderKind, query: string) => {
    setErrorMsg(null);
    setSelectedEntry(null);
    setOffers([]);
    setOfferNote(null);

    const meta = KIND_OPTIONS.find((k) => k.id === targetKind);
    if (meta?.directOffers) {
      setCatalogItems([]);
      setLoadingOffers(true);
      try {
        const res = await adminFetchBulkEpinOffersAction(targetKind, "", lang);
        if (!res.ok) {
          setErrorMsg(res.error);
          return;
        }
        setOffers(res.offers);
        setOfferNote(res.note || null);
      } finally {
        setLoadingOffers(false);
      }
      return;
    }

    setLoadingCatalog(true);
    try {
      const res = await adminSearchBulkEpinCatalogAction(
        targetKind as BulkEpinCatalogKind,
        query,
        lang
      );
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setCatalogItems(res.items);
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const meta = KIND_OPTIONS.find((k) => k.id === kind);

    async function fetchInitial() {
      if (meta?.directOffers) {
        const res = await adminFetchBulkEpinOffersAction(kind, "", lang);
        if (cancelled) return;
        setCatalogItems([]);
        setSelectedEntry(null);
        if (!res.ok) {
          setErrorMsg(res.error);
          setOffers([]);
        } else {
          setErrorMsg(null);
          setOffers(res.offers);
          setOfferNote(res.note || null);
        }
        setLoadingOffers(false);
        setLoadingCatalog(false);
        return;
      }

      const res = await adminSearchBulkEpinCatalogAction(
        kind as BulkEpinCatalogKind,
        defaultSearch,
        lang
      );
      if (cancelled) return;
      setSelectedEntry(null);
      setOffers([]);
      setOfferNote(null);
      if (!res.ok) {
        setErrorMsg(res.error);
        setCatalogItems([]);
      } else {
        setErrorMsg(null);
        setCatalogItems(res.items);
      }
      setLoadingCatalog(false);
      setLoadingOffers(false);
    }

    void fetchInitial();
    return () => {
      cancelled = true;
    };
  }, [open, kind, lang, defaultSearch]);

  const handleSelectEntry = async (entry: SupplierCatalogEntry) => {
    setSelectedEntry(entry);
    setOffers([]);
    setOfferNote(null);
    setErrorMsg(null);
    setLoadingOffers(true);
    try {
      const res = await adminFetchBulkEpinOffersAction(kind, entry.id, lang);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setOffers(res.offers);
      setOfferNote(res.note || entry.note || null);
    } finally {
      setLoadingOffers(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[88vh] rounded-2xl border border-[#243044] bg-[#111827] text-[#E5EDF7] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#243044] bg-[#131B29] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[14px] sm:text-[15px] font-bold text-[#E5EDF7]">
                {isAr ? "متصفح كتالوج Bulk Epin الحي" : "Live Bulk Epin Catalog Picker"}
              </h3>
              <p className="text-[12px] text-[#94A3B8]">
                {isAr
                  ? "اختر منتجاً ثم باقة لتعبئة معرف المورد والحقول وتكلفة الشراء الحية تلقائياً."
                  : "Browse live products and offers to auto-map supplier SKU, fields, and live cost."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[#243044] bg-[#182234] hover:bg-[#1E293B] text-[#94A3B8] hover:text-[#E5EDF7] inline-flex items-center justify-center transition-colors"
            aria-label={isAr ? "إغلاق" : "Close"}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Kind Filter + Search */}
        <div className="px-5 py-3 border-b border-[#243044] space-y-3 bg-[#0B0F17]">
          <div className="flex flex-wrap gap-1.5">
            {KIND_OPTIONS.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => {
                  setKind(k.id);
                  setSearch("");
                }}
                className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  kind === k.id
                    ? "border-emerald-500 bg-emerald-500 text-[#052E16]"
                    : "border-[#243044] bg-[#182234] text-[#94A3B8] hover:text-[#E5EDF7] hover:border-[#334155]"
                }`}
              >
                {isAr ? k.labelAr : k.labelEn}
              </button>
            ))}
          </div>

          {!activeKindMeta?.directOffers && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void loadCatalog(kind, search);
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    isAr
                      ? "ابحث بالاسم (مثل PUBG أو Free Fire أو Steam أو PlayStation)..."
                      : "Search by product name (PUBG, Steam, PlayStation)..."
                  }
                  className="w-full rounded-xl border border-[#243044] bg-[#182234] ps-9 pe-3 py-2 text-[13px] text-[#E5EDF7] placeholder:text-[#64748B] outline-none focus:border-emerald-500/70"
                />
              </div>
              <button
                type="submit"
                disabled={loadingCatalog}
                className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-[#052E16] px-4 py-2 text-[13px] font-bold transition-colors disabled:opacity-50"
              >
                {loadingCatalog ? "..." : isAr ? "بحث" : "Search"}
              </button>
            </form>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/12 px-4 py-3 text-[13px] text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Products Column */}
            {!activeKindMeta?.directOffers && (
              <div className="lg:col-span-5 rounded-2xl border border-[#243044] bg-[#0B0F17] p-3 space-y-2 max-h-[46vh] overflow-y-auto">
                <p className="text-[12px] font-semibold text-[#94A3B8] px-1">
                  {isAr ? "المنتجات" : "Catalog Products"} ({catalogItems.length})
                </p>
                {loadingCatalog ? (
                  <div className="py-12 flex items-center justify-center text-[#94A3B8] text-[13px] gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                    <span>{isAr ? "جاري تحميل الكتالوج..." : "Loading catalog..."}</span>
                  </div>
                ) : catalogItems.length === 0 ? (
                  <p className="py-10 text-center text-[13px] text-[#64748B]">
                    {isAr ? "لا توجد نتائج مطابقة." : "No products matched."}
                  </p>
                ) : (
                  catalogItems.map((entry) => {
                    const active = selectedEntry?.id === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => void handleSelectEntry(entry)}
                        className={`w-full rounded-xl border p-2.5 text-start transition-colors flex items-center justify-between gap-2 ${
                          active
                            ? "border-emerald-500/60 bg-emerald-500/12"
                            : "border-[#243044] bg-[#111827] hover:bg-[#182234]"
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="block text-[13px] font-semibold text-[#E5EDF7] truncate">
                            {entry.name}
                          </span>
                          <span
                            dir="ltr"
                            className="block font-mono text-[11px] text-[#94A3B8] truncate"
                          >
                            ID: {entry.id}
                            {entry.region ? ` · ${entry.region}` : ""}
                            {entry.platform ? ` · ${entry.platform}` : ""}
                          </span>
                        </div>
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0 opacity-75" />
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {/* Offers Column */}
            <div
              className={`${
                activeKindMeta?.directOffers ? "lg:col-span-12" : "lg:col-span-7"
              } rounded-2xl border border-[#243044] bg-[#0B0F17] p-3.5 space-y-2.5 max-h-[46vh] overflow-y-auto`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-semibold text-[#94A3B8]">
                  {selectedEntry
                    ? `${selectedEntry.name} — ${isAr ? "العروض المتاحة" : "Offers"} (${offers.length})`
                    : `${isAr ? "الباقات والأسعار الحية" : "Live Offers"} (${offers.length})`}
                </p>
              </div>

              {offerNote && (
                <p className="rounded-xl border border-[#243044] bg-[#111827] px-3 py-2 text-[12px] text-[#94A3B8]">
                  {offerNote}
                </p>
              )}

              {loadingOffers ? (
                <div className="py-12 flex items-center justify-center text-[#94A3B8] text-[13px] gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  <span>{isAr ? "جاري جلب الأسعار والحقول..." : "Loading live offers..."}</span>
                </div>
              ) : offers.length === 0 ? (
                <p className="py-12 text-center text-[13px] text-[#64748B]">
                  {activeKindMeta?.directOffers
                    ? isAr
                      ? "لا توجد عروض متاحة حالياً."
                      : "No offers returned."
                    : isAr
                      ? "اختر منتجاً من القائمة لعرض عروضه وأسعاره بالدولار."
                      : "Select a product on the left to inspect its offers."}
                </p>
              ) : (
                <div className="space-y-2">
                  {offers.map((offer) => (
                    <div
                      key={`${offer.kind}-${offer.productKey}-${offer.name}`}
                      className="rounded-xl border border-[#243044] bg-[#111827] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-[13px] font-bold text-[#E5EDF7] leading-snug">
                          {offer.name}
                        </p>
                        <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-[#94A3B8]">
                          <span dir="ltr">key: {offer.productKey}</span>
                          {offer.stock !== null && offer.stock !== undefined && (
                            <span
                              className={
                                offer.stock > 0 ? "text-emerald-400" : "text-rose-400"
                              }
                            >
                              · stock: {offer.stock}
                            </span>
                          )}
                          {offer.requiredFields.length > 0 && (
                            <span className="text-[#E5EDF7]">
                              · fields: {offer.requiredFields.map((f) => f.key).join(", ")}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          dir="ltr"
                          className="font-mono text-[13px] font-bold text-emerald-400 tabular-nums"
                        >
                          {offer.priceUsd > 0
                            ? `$${offer.priceUsd.toFixed(4)}`
                            : isAr
                              ? "تسعير متغير"
                              : "Variable"}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectOffer({
                              supplierProductId: offer.productKey,
                              supplierMeta: {
                                kind: offer.kind,
                                product_key: offer.productKey,
                                parent_id: offer.parentId,
                                offer_name: offer.name,
                                required_fields: offer.requiredFields,
                                fixed_params: offer.fixedParams,
                              },
                              offerName: offer.name,
                              costUsd: offer.priceUsd,
                            });
                            onClose();
                          }}
                          className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-[#052E16] px-3 py-1.5 text-[12px] font-bold transition-colors"
                        >
                          {isAr ? "اعتماد الباقة" : "Select"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
