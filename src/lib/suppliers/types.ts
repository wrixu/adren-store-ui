import type { SupplierProvider } from "@/types/store";

export type BulkEpinCatalogKind =
  | "topups"
  | "giftcards"
  | "gamekeys"
  | "manual"
  | "steam-gift";

export type BulkEpinOrderKind =
  | BulkEpinCatalogKind
  | "steam-topup"
  | "telegram-stars"
  | "telegram-premium";

export interface SupplierFieldDescriptor {
  key: string;
  label?: string;
  type?: string;
  required?: boolean;
  options?: Array<string | { label: string; value: string }>;
}

export interface SupplierMarkupRule {
  markup_type: "percent" | "fixed";
  markup_value: number;
  rounding: "none" | "99" | "95";
}

export interface SupplierMetaConfig {
  kind?: BulkEpinOrderKind;
  product_key?: string;
  parent_id?: string | number;
  offer_name?: string;
  params_map?: Record<string, string>;
  fixed_params?: Record<string, unknown>;
  title?: string;
  required_fields?: SupplierFieldDescriptor[];
  note?: string;
  markup_rule?: SupplierMarkupRule;
}

export interface SupplierBalanceResult {
  ok: true;
  provider: SupplierProvider;
  balanceUsd: number;
  currency: string;
  totalSpentUsd?: number;
  totalToppedUpUsd?: number;
  webhookConfigured?: boolean;
  webhookEnabled?: boolean;
  webhookUrl?: string | null;
}

export interface SupplierCatalogEntry {
  id: string;
  kind: BulkEpinCatalogKind;
  name: string;
  note?: string | null;
  region?: string | null;
  platform?: string | null;
  appid?: number | null;
  imageUrl?: string | null;
}

export interface SupplierOfferOption {
  productKey: string;
  kind: BulkEpinOrderKind;
  parentId?: string;
  name: string;
  priceUsd: number;
  stock?: number | null;
  minQuantity?: number;
  maxQuantity?: number;
  region?: string | null;
  requiredFields: SupplierFieldDescriptor[];
  fixedParams?: Record<string, unknown>;
}

export interface SupplierQuoteInput {
  kind: BulkEpinOrderKind;
  productKey: string;
  quantity: number;
  params: Record<string, unknown>;
}

export interface SupplierQuoteResult {
  ok: boolean;
  totalUsd?: number;
  unitPriceUsd?: number;
  balanceUsd?: number;
  canPay?: boolean;
  errorCode?: string;
  errorMessage?: string;
  httpStatus?: number;
  raw?: unknown;
}

export interface SupplierCreateOrderInput extends SupplierQuoteInput {
  title?: string;
  idempotencyKey: string;
}

export type SupplierNormalizedOrderStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "cancelled"
  | "refunded";

export interface SupplierOrderResult {
  ok: boolean;
  ambiguous?: boolean;
  supplierOrderId?: string;
  providerOrderId?: string | null;
  status?: SupplierNormalizedOrderStatus;
  totalUsd?: number;
  codes: string[];
  deliveryNote?: string;
  duplicate?: boolean;
  errorCode?: string;
  errorMessage?: string;
  httpStatus?: number;
  raw?: unknown;
}

export interface SupplierAdapter {
  provider: SupplierProvider;
  displayName: string;
  isConfigured(): boolean;
  getBalance(): Promise<
    SupplierBalanceResult | { ok: false; error: string; httpStatus?: number }
  >;
  listCatalog(params: {
    kind: BulkEpinCatalogKind;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<
    | { ok: true; items: SupplierCatalogEntry[]; hasMore: boolean }
    | { ok: false; error: string; errorCode?: string; httpStatus?: number }
  >;
  listOffers(params: {
    kind: BulkEpinOrderKind;
    id?: string;
  }): Promise<
    | {
        ok: true;
        offers: SupplierOfferOption[];
        note?: string;
        rates?: unknown;
      }
    | { ok: false; error: string; errorCode?: string; httpStatus?: number }
  >;
  getQuote(input: SupplierQuoteInput): Promise<SupplierQuoteResult>;
  createOrder(input: SupplierCreateOrderInput): Promise<SupplierOrderResult>;
  getOrderStatus(supplierOrderId: string): Promise<SupplierOrderResult>;
}
