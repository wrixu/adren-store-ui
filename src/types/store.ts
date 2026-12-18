export type Lang = "ar" | "en";
export type Currency = "USD" | "SYP";
export type ThemeVersion = "v1" | "v2" | "v3" | "v4";
export type ActiveTab = "store" | "wallet" | "orders" | "top_buyers" | "api" | "account";

export type CategoryId =
  | "all"
  | "games_id"
  | "gift_cards"
  | "apps_ai"
  | "telegram"
  | "social"
  | "balance";

export type DeliveryType = "instant_id" | "auto_code" | "username_gift";

export type PaymentMethodId =
  | "wallet"
  | "usdt"
  | "binance"
  | "sham_cash"
  | "syriatel_cash";

export interface ProductPackage {
  id: string;
  labelAr: string;
  labelEn: string;
  priceUsd: number;
  stock: number;
  popular?: boolean;
}

export interface Product {
  id: string;
  category: Exclude<CategoryId, "all">;
  nameAr: string;
  nameEn: string;
  brandTag: string;
  subtitleAr: string;
  subtitleEn: string;
  deliveryType: DeliveryType;
  deliverySpeedAr: string;
  deliverySpeedEn: string;
  image: string;
  accentHex: string;
  surfaceTint: string;
  bestSeller?: boolean;
  featured?: boolean;
  defaultPackageId: string;
  packages: ProductPackage[];
  samplePlayerId?: string;
}

export interface PaymentMethod {
  id: PaymentMethodId;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  subtitleEn: string;
  mode: "auto" | "manual";
  feePercent: number;
}

export type OrderStatus = "completed" | "processing" | "pending_manual";

export interface OrderRecord {
  id: string;
  productId: string;
  productNameAr: string;
  productNameEn: string;
  packageLabelAr: string;
  packageLabelEn: string;
  priceUsd: number;
  paymentMethod: PaymentMethodId;
  status: OrderStatus;
  targetValue?: string;
  verifiedPlayerName?: string;
  voucherCode?: string;
  createdAtAr: string;
  createdAtEn: string;
  image: string;
}

export interface WalletTransaction {
  id: string;
  type: "deposit" | "purchase" | "refund";
  titleAr: string;
  titleEn: string;
  methodAr: string;
  methodEn: string;
  amountUsd: number; // positive for deposit/refund, negative for purchase
  status: "completed" | "pending";
  timeAr: string;
  timeEn: string;
}

export interface TopBuyer {
  rank: number;
  maskedHandle: string;
  tierAr: string;
  tierEn: string;
  ordersCount: number;
  totalSpentUsd: number;
  favoriteCategoryAr: string;
  favoriteCategoryEn: string;
  streakDays: number;
}

export interface BagItem {
  id: string;
  product: Product;
  pkg: ProductPackage;
  quantity: number;
  targetValue?: string;
  verifiedPlayerName?: string;
}
