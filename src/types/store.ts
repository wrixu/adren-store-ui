export type Lang = "ar" | "en";
export type Currency = "USD" | "SYP";
export type VipTier = "standard" | "silver" | "emerald_noir";
export type DeliveryType = "id_topup" | "digital_code" | "external_api";
export type FulfillmentMode = "vault" | "supplier_api" | "manual";
export type SupplierProvider = "bulkepin";
export type OrderStatus = "pending" | "processing" | "completed" | "rejected";
export type DepositStatus = "pending" | "approved" | "rejected";

export interface ProductCustomFieldOption {
  label: string;
  value: string;
}

export interface ProductCustomField {
  key: string;
  label_ar: string;
  label_en: string;
  placeholder?: string;
  required?: boolean;
  type?: "text" | "number" | "select";
  options?: Array<string | ProductCustomFieldOption>;
}

export interface StoreCategory {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  sort_order: number;
  is_active: boolean;
}

export interface StorePackage {
  id: string;
  product_id: string;
  slug: string;
  label_ar: string;
  label_en: string;
  price_usd: number;
  silver_price_usd: number | null;
  noir_price_usd: number | null;
  manual_stock: number;
  low_stock_threshold: number;
  available_stock: number;
  is_popular: boolean;
  is_active: boolean;
  sort_order: number;
  fulfillment_mode?: FulfillmentMode;
}

export interface StoreProduct {
  id: string;
  slug: string;
  category_id: string;
  category_slug?: string;
  name_ar: string;
  name_en: string;
  brand_tag: string;
  subtitle_ar: string;
  subtitle_en: string;
  delivery_type: DeliveryType;
  delivery_speed_ar: string;
  delivery_speed_en: string;
  image_url: string;
  accent_hex: string;
  surface_tint: string;
  custom_fields: ProductCustomField[];
  is_featured: boolean;
  is_best_seller: boolean;
  is_active: boolean;
  sort_order: number;
  packages: StorePackage[];
}

export interface FaqItem {
  q_ar: string;
  q_en: string;
  a_ar: string;
  a_en: string;
}

export interface StoreSettings {
  usd_to_syp_rate: number;
  store_name_ar: string;
  store_name_en: string;
  hero_banner_title_ar: string;
  hero_banner_title_en: string;
  hero_banner_subtitle_ar: string;
  hero_banner_subtitle_en: string;
  promo_banner_enabled: boolean;
  promo_banner_text_ar: string;
  promo_banner_text_en: string;
  live_ticker_enabled: boolean;
  telegram_support_url: string;
  whatsapp_support_number: string;
  faq_content: FaqItem[];
  terms_content_ar: string;
  terms_content_en: string;
  refund_policy_ar: string;
  refund_policy_en: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  telegram_username: string;
  avatar_url: string;
  role: "customer" | "admin";
  vip_tier: VipTier;
  vip_discount_percent: number;
  balance_usd: number;
  total_spent_usd: number;
  orders_count: number;
  is_banned: boolean;
  created_at: string;
}

export interface PaymentMethodRecord {
  id: string;
  name_ar: string;
  name_en: string;
  instructions_ar: string;
  instructions_en: string;
  account_address: string;
  account_label_ar: string;
  account_label_en: string;
  fee_percent: number;
  bonus_percent: number;
  min_deposit_usd: number;
  max_deposit_usd: number;
  mode: "manual" | "auto";
  is_enabled: boolean;
  sort_order: number;
}

export interface DepositRecord {
  id: string;
  deposit_code: string;
  user_id: string;
  payment_method: string;
  amount_usd: number;
  fee_usd: number;
  bonus_usd: number;
  net_credit_usd: number;
  exchange_rate_snapshot: number;
  transaction_ref: string;
  receipt_path: string;
  user_note: string;
  status: DepositStatus;
  verification_source?: string;
  external_reference?: string | null;
  admin_note: string;
  rejection_reason: string;
  created_at: string;
  reviewed_at: string | null;
}

export interface ClaimedCodeRecord {
  id: string;
  code: string;
  claimed_at: string | null;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  user_id: string;
  product_id: string;
  package_id: string;
  quantity: number;
  product_name_ar: string;
  product_name_en: string;
  package_label_ar: string;
  package_label_en: string;
  delivery_type: DeliveryType;
  unit_price_usd: number;
  total_price_usd: number;
  exchange_rate_snapshot: number;
  vip_tier_snapshot: VipTier;
  target_inputs: Record<string, string>;
  status: OrderStatus;
  delivery_note: string;
  rejection_reason: string;
  refunded_at: string | null;
  processed_at: string | null;
  created_at: string;
  fulfillment_mode?: FulfillmentMode;
  codes?: ClaimedCodeRecord[];
  product_slug?: string;
  product_image?: string;
}

export interface WalletTransactionRecord {
  id: string;
  tx_code: string;
  user_id: string;
  type: "deposit" | "purchase" | "refund" | "admin_adjustment";
  amount_usd: number;
  balance_before: number;
  balance_after: number;
  reference_type: "order" | "deposit" | "admin";
  reference_id: string | null;
  title_ar: string;
  title_en: string;
  note: string;
  created_at: string;
}

export interface TopBuyerRecord {
  rank: number;
  masked_handle: string;
  vip_tier: VipTier;
  orders_count: number;
  total_spent_usd: number;
}

export interface LiveDispatchRecord {
  order_number: string;
  product_name_ar: string;
  product_name_en: string;
  package_label_ar: string;
  package_label_en: string;
  created_at: string;
}

export interface BagItem {
  id: string;
  product: StoreProduct;
  pkg: StorePackage;
  quantity: number;
  targetInputs: Record<string, string>;
}

export interface SupportTicketRecord {
  id: string;
  ticket_code: string;
  user_id: string;
  order_id: string | null;
  subject: string;
  category: "general" | "order_issue" | "deposit_issue" | "api_reseller";
  status: "open" | "answered" | "closed";
  created_at: string;
  updated_at: string;
}

export interface SupportMessageRecord {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_role: "customer" | "admin";
  message: string;
  created_at: string;
}

export interface ApiKeyRecord {
  id: string;
  label: string;
  key_prefix: string;
  is_active: boolean;
  last_used_at: string | null;
  created_at: string;
}

export interface AdminAuditLogRecord {
  id: string;
  actor_id: string | null;
  actor_email: string;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown>;
  created_at: string;
}
