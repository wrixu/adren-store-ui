import { createAdminClient } from "@/lib/supabase/admin";
import { isOwnerAdminEmail } from "@/lib/auth/guards";
import { isOxaPayConfigured } from "@/lib/crypto/oxapay";
import { bulkEpinAdapter, normalizeBulkEpinMeta } from "@/lib/suppliers/bulkepin";
import type { SupplierMetaConfig } from "@/lib/suppliers/types";
import type {
  AdminAuditLogRecord,
  ApiKeyRecord,
  DeliveryType,
  DepositRecord,
  FulfillmentMode,
  OrderRecord,
  PaymentMethodRecord,
  StoreCategory,
  StoreSettings,
  SupportMessageRecord,
  SupportTicketRecord,
  UserProfile,
} from "@/types/store";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";

export interface AdminPackageItem {
  id: string;
  product_id: string;
  slug: string;
  label_ar: string;
  label_en: string;
  price_usd: number;
  silver_price_usd: number | null;
  noir_price_usd: number | null;
  cost_usd: number;
  manual_stock: number;
  low_stock_threshold: number;
  available_codes_count: number;
  is_popular: boolean;
  is_active: boolean;
  sort_order: number;
  fulfillment_mode: FulfillmentMode;
  supplier_provider: string | null;
  supplier_product_id: string | null;
  supplier_meta: SupplierMetaConfig;
  max_supplier_cost_usd: number | null;
  auto_fallback_to_manual: boolean;
}

export interface AdminProductItem {
  id: string;
  slug: string;
  category_id: string;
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
  custom_fields: {
    key: string;
    label_ar: string;
    label_en: string;
    placeholder?: string;
    required?: boolean;
    type?: "text" | "number" | "select";
  }[];
  is_featured: boolean;
  is_best_seller: boolean;
  is_active: boolean;
  sort_order: number;
  packages: AdminPackageItem[];
}

export interface AdminDigitalCodeRow {
  id: string;
  package_id: string;
  code: string;
  status: "available" | "claimed" | "revoked";
  claimed_at: string | null;
  created_at: string;
}

export interface AdminOrderItem extends OrderRecord {
  user_email: string;
  total_cost_usd: number;
  supplier_provider: string | null;
  supplier_order_id: string | null;
  supplier_status: string | null;
  supplier_cost_usd: number | null;
}

export interface BulkEpinHealthInfo {
  configured: boolean;
  ok: boolean;
  balanceUsd: number | null;
  currency: string;
  webhookConfigured: boolean;
  webhookEnabled: boolean;
  error?: string;
}

export interface AdminDepositItem extends DepositRecord {
  user_email: string;
}

export interface AdminUserItem extends UserProfile {
  api_keys: ApiKeyRecord[];
  has_verified_totp: boolean;
  is_owner: boolean;
}

export async function getAdminDashboardData() {
  const admin = createAdminClient();

  const [
    settingsRes,
    catRes,
    prodRes,
    pkgRes,
    pkgCostRes,
    codesRes,
    ordersRes,
    orderCostsRes,
    depositsRes,
    methodsRes,
    profilesRes,
    apiKeysRes,
    ticketsRes,
    messagesRes,
    auditLogsRes,
    mfaStatusRes,
    bulkEpinBalRes,
  ] = await Promise.all([
    admin.from("store_settings").select("*").eq("id", 1).maybeSingle(),
    admin.from("categories").select("*").order("sort_order", { ascending: true }),
    admin.from("products").select("*").order("sort_order", { ascending: true }),
    admin.from("product_packages").select("*").order("sort_order", { ascending: true }),
    admin.from("product_package_costs").select("*"),
    admin
      .from("digital_codes")
      .select("id, package_id, code, status, claimed_at, created_at")
      .order("created_at", { ascending: false })
      .limit(300),
    admin.from("orders").select("*").order("created_at", { ascending: false }).limit(120),
    admin.from("order_costs").select("*"),
    admin.from("deposits").select("*").order("created_at", { ascending: false }).limit(100),
    admin.from("payment_methods").select("*").order("sort_order", { ascending: true }),
    admin.from("profiles").select("*").order("created_at", { ascending: false }).limit(200),
    admin.from("api_keys").select("*").order("created_at", { ascending: false }),
    admin.from("support_tickets").select("*").order("updated_at", { ascending: false }).limit(80),
    admin.from("support_messages").select("*").order("created_at", { ascending: true }),
    admin.from("admin_audit_logs").select("*").order("created_at", { ascending: false }).limit(80),
    admin.rpc("get_admin_mfa_statuses"),
    bulkEpinAdapter.isConfigured()
      ? bulkEpinAdapter.getBalance().catch(() => ({
          ok: false as const,
          error: "Connection failed",
        }))
      : Promise.resolve({
          ok: false as const,
          error: "BULKEPIN_API_KEY missing",
        }),
  ]);

  const settings: StoreSettings = settingsRes.data
    ? {
        usd_to_syp_rate: Number(settingsRes.data.usd_to_syp_rate ?? 15200),
        store_name_ar: settingsRes.data.store_name_ar ?? DEFAULT_STORE_SETTINGS.store_name_ar,
        store_name_en: settingsRes.data.store_name_en ?? DEFAULT_STORE_SETTINGS.store_name_en,
        hero_banner_title_ar: settingsRes.data.hero_banner_title_ar ?? "",
        hero_banner_title_en: settingsRes.data.hero_banner_title_en ?? "",
        hero_banner_subtitle_ar: settingsRes.data.hero_banner_subtitle_ar ?? "",
        hero_banner_subtitle_en: settingsRes.data.hero_banner_subtitle_en ?? "",
        promo_banner_enabled: Boolean(settingsRes.data.promo_banner_enabled),
        promo_banner_text_ar: settingsRes.data.promo_banner_text_ar ?? "",
        promo_banner_text_en: settingsRes.data.promo_banner_text_en ?? "",
        live_ticker_enabled: Boolean(settingsRes.data.live_ticker_enabled),
        telegram_support_url: settingsRes.data.telegram_support_url ?? "",
        whatsapp_support_number: settingsRes.data.whatsapp_support_number ?? "",
        faq_content: Array.isArray(settingsRes.data.faq_content)
          ? settingsRes.data.faq_content
          : [],
        terms_content_ar: settingsRes.data.terms_content_ar ?? "",
        terms_content_en: settingsRes.data.terms_content_en ?? "",
        refund_policy_ar: settingsRes.data.refund_policy_ar ?? "",
        refund_policy_en: settingsRes.data.refund_policy_en ?? "",
      }
    : DEFAULT_STORE_SETTINGS;

  const emailById = new Map(
    (profilesRes.data ?? []).map((p) => [p.id as string, p.email as string])
  );
  const costByPkgId = new Map(
    (pkgCostRes.data ?? []).map((c) => [
      c.package_id as string,
      Number(c.cost_usd ?? 0),
    ])
  );
  const orderCostById = new Map(
    (orderCostsRes.data ?? []).map((c) => [
      c.order_id as string,
      Number(c.total_cost_usd ?? 0),
    ])
  );

  const availCodeCountByPkg = new Map<string, number>();
  const digitalCodes: AdminDigitalCodeRow[] = (codesRes.data ?? []).map((c) => {
    if (c.status === "available") {
      availCodeCountByPkg.set(
        c.package_id,
        (availCodeCountByPkg.get(c.package_id) ?? 0) + 1
      );
    }
    return {
      id: c.id,
      package_id: c.package_id,
      code: c.code,
      status: c.status,
      claimed_at: c.claimed_at,
      created_at: c.created_at,
    };
  });

  const packagesByProduct = new Map<string, AdminPackageItem[]>();
  for (const row of pkgRes.data ?? []) {
    const pkg: AdminPackageItem = {
      id: row.id,
      product_id: row.product_id,
      slug: row.slug,
      label_ar: row.label_ar,
      label_en: row.label_en,
      price_usd: Number(row.price_usd),
      silver_price_usd:
        row.silver_price_usd !== null ? Number(row.silver_price_usd) : null,
      noir_price_usd:
        row.noir_price_usd !== null ? Number(row.noir_price_usd) : null,
      cost_usd: costByPkgId.get(row.id) ?? 0,
      manual_stock: Number(row.manual_stock ?? 0),
      low_stock_threshold: Number(row.low_stock_threshold ?? 5),
      available_codes_count: availCodeCountByPkg.get(row.id) ?? 0,
      is_popular: Boolean(row.is_popular),
      is_active: Boolean(row.is_active),
      sort_order: Number(row.sort_order ?? 0),
      fulfillment_mode: (row.fulfillment_mode as FulfillmentMode) || "manual",
      supplier_provider: row.supplier_provider ?? null,
      supplier_product_id: row.supplier_product_id ?? null,
      supplier_meta: normalizeBulkEpinMeta(
        row.supplier_product_id,
        row.supplier_meta
      ),
      max_supplier_cost_usd:
        row.max_supplier_cost_usd !== null && row.max_supplier_cost_usd !== undefined
          ? Number(row.max_supplier_cost_usd)
          : null,
      auto_fallback_to_manual: row.auto_fallback_to_manual !== false,
    };
    const arr = packagesByProduct.get(row.product_id) ?? [];
    arr.push(pkg);
    packagesByProduct.set(row.product_id, arr);
  }

  const categories: StoreCategory[] = (catRes.data ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    name_ar: c.name_ar,
    name_en: c.name_en,
    sort_order: Number(c.sort_order ?? 0),
    is_active: Boolean(c.is_active),
  }));

  const products: AdminProductItem[] = (prodRes.data ?? []).map((p) => ({
    id: p.id,
    slug: p.slug,
    category_id: p.category_id,
    name_ar: p.name_ar,
    name_en: p.name_en,
    brand_tag: p.brand_tag,
    subtitle_ar: p.subtitle_ar ?? "",
    subtitle_en: p.subtitle_en ?? "",
    delivery_type: p.delivery_type,
    delivery_speed_ar: p.delivery_speed_ar ?? "",
    delivery_speed_en: p.delivery_speed_en ?? "",
    image_url: p.image_url ?? "",
    accent_hex: p.accent_hex ?? "#10B981",
    surface_tint: p.surface_tint ?? "#121821",
    custom_fields: Array.isArray(p.custom_fields) ? p.custom_fields : [],
    is_featured: Boolean(p.is_featured),
    is_best_seller: Boolean(p.is_best_seller),
    is_active: Boolean(p.is_active),
    sort_order: Number(p.sort_order ?? 0),
    packages: packagesByProduct.get(p.id) ?? [],
  }));

  const orders: AdminOrderItem[] = (ordersRes.data ?? []).map((o) => ({
    id: o.id,
    order_number: o.order_number,
    user_id: o.user_id,
    user_email: emailById.get(o.user_id) ?? "unknown",
    product_id: o.product_id,
    package_id: o.package_id,
    quantity: Number(o.quantity ?? 1),
    product_name_ar: o.product_name_ar,
    product_name_en: o.product_name_en,
    package_label_ar: o.package_label_ar,
    package_label_en: o.package_label_en,
    delivery_type: o.delivery_type,
    unit_price_usd: Number(o.unit_price_usd),
    total_price_usd: Number(o.total_price_usd),
    total_cost_usd: orderCostById.get(o.id) ?? 0,
    exchange_rate_snapshot: Number(o.exchange_rate_snapshot),
    vip_tier_snapshot: o.vip_tier_snapshot,
    target_inputs: (o.target_inputs as Record<string, string>) || {},
    status: o.status,
    delivery_note: o.delivery_note ?? "",
    rejection_reason: o.rejection_reason ?? "",
    refunded_at: o.refunded_at,
    processed_at: o.processed_at,
    created_at: o.created_at,
    supplier_provider: o.supplier_provider ?? null,
    supplier_order_id: o.supplier_order_id ?? null,
    supplier_status: o.supplier_status ?? null,
    supplier_cost_usd:
      o.supplier_cost_usd !== null && o.supplier_cost_usd !== undefined
        ? Number(o.supplier_cost_usd)
        : null,
  }));

  const deposits: AdminDepositItem[] = (depositsRes.data ?? []).map((d) => ({
    id: d.id,
    deposit_code: d.deposit_code,
    user_id: d.user_id,
    user_email: emailById.get(d.user_id) ?? "unknown",
    payment_method: d.payment_method,
    amount_usd: Number(d.amount_usd),
    fee_usd: Number(d.fee_usd ?? 0),
    bonus_usd: Number(d.bonus_usd ?? 0),
    net_credit_usd: Number(d.net_credit_usd),
    exchange_rate_snapshot: Number(d.exchange_rate_snapshot),
    transaction_ref: d.transaction_ref,
    receipt_path: d.receipt_path ?? "",
    user_note: d.user_note ?? "",
    status: d.status,
    verification_source: d.verification_source ?? "manual",
    external_reference: d.external_reference ?? null,
    admin_note: d.admin_note ?? "",
    rejection_reason: d.rejection_reason ?? "",
    created_at: d.created_at,
    reviewed_at: d.reviewed_at,
  }));

  const paymentMethods: PaymentMethodRecord[] = (methodsRes.data ?? []).map(
    (m) => ({
      id: m.id,
      name_ar: m.name_ar,
      name_en: m.name_en,
      instructions_ar: m.instructions_ar ?? "",
      instructions_en: m.instructions_en ?? "",
      account_address: m.account_address ?? "",
      account_label_ar: m.account_label_ar ?? "",
      account_label_en: m.account_label_en ?? "",
      fee_percent: Number(m.fee_percent ?? 0),
      bonus_percent: Number(m.bonus_percent ?? 0),
      min_deposit_usd: Number(m.min_deposit_usd ?? 1),
      max_deposit_usd: Number(m.max_deposit_usd ?? 5000),
      mode: m.mode,
      is_enabled: Boolean(m.is_enabled),
      sort_order: Number(m.sort_order ?? 0),
    })
  );

  const keysByUser = new Map<string, ApiKeyRecord[]>();
  for (const k of apiKeysRes.data ?? []) {
    const arr = keysByUser.get(k.user_id) ?? [];
    arr.push({
      id: k.id,
      label: k.label,
      key_prefix: k.key_prefix,
      is_active: Boolean(k.is_active),
      last_used_at: k.last_used_at,
      created_at: k.created_at,
    });
    keysByUser.set(k.user_id, arr);
  }

  const mfaByUserId = new Map<string, boolean>(
    ((mfaStatusRes.data as Array<{ user_id: string; has_verified_totp: boolean }> | null) ?? []).map(
      (row) => [row.user_id, Boolean(row.has_verified_totp)]
    )
  );

  const users: AdminUserItem[] = (profilesRes.data ?? []).map((u) => ({
    id: u.id,
    email: u.email,
    full_name: u.full_name ?? "",
    telegram_username: u.telegram_username ?? "",
    avatar_url: u.avatar_url ?? "",
    role: u.role,
    vip_tier: u.vip_tier,
    vip_discount_percent: Number(u.vip_discount_percent ?? 0),
    balance_usd: Number(u.balance_usd ?? 0),
    total_spent_usd: Number(u.total_spent_usd ?? 0),
    orders_count: Number(u.orders_count ?? 0),
    is_banned: Boolean(u.is_banned),
    created_at: u.created_at,
    api_keys: keysByUser.get(u.id) ?? [],
    has_verified_totp: mfaByUserId.get(u.id) ?? false,
    is_owner: isOwnerAdminEmail(u.email),
  }));

  const auditLogs: AdminAuditLogRecord[] = (auditLogsRes.data ?? []).map(
    (log) => ({
      id: log.id,
      actor_id: log.actor_id,
      actor_email: log.actor_email ?? "",
      action: log.action,
      target_type: log.target_type ?? "",
      target_id: log.target_id ?? "",
      details: (log.details as Record<string, unknown>) || {},
      created_at: log.created_at,
    })
  );

  const tickets: SupportTicketRecord[] = (ticketsRes.data ?? []).map((t) => ({
    id: t.id,
    ticket_code: t.ticket_code,
    user_id: t.user_id,
    order_id: t.order_id,
    subject: t.subject,
    category: t.category,
    status: t.status,
    created_at: t.created_at,
    updated_at: t.updated_at,
  }));

  const messagesByTicket: Record<string, SupportMessageRecord[]> = {};
  for (const m of messagesRes.data ?? []) {
    const arr = messagesByTicket[m.ticket_id] ?? [];
    arr.push({
      id: m.id,
      ticket_id: m.ticket_id,
      sender_id: m.sender_id,
      sender_role: m.sender_role,
      message: m.message,
      created_at: m.created_at,
    });
    messagesByTicket[m.ticket_id] = arr;
  }

  const startOfDayIso = new Date();
  startOfDayIso.setUTCHours(0, 0, 0, 0);

  const todaysDepositsUsd = deposits
    .filter(
      (d) =>
        d.status === "approved" &&
        new Date(d.reviewed_at || d.created_at) >= startOfDayIso
    )
    .reduce((sum, d) => sum + d.amount_usd, 0);

  const nonRejectedOrders = orders.filter((o) => o.status !== "rejected");
  const totalRevenueUsd = nonRejectedOrders.reduce(
    (sum, o) => sum + o.total_price_usd,
    0
  );
  const netProfitUsd = nonRejectedOrders.reduce(
    (sum, o) => sum + (o.total_price_usd - o.total_cost_usd),
    0
  );

  const pendingOrdersCount = orders.filter(
    (o) => o.status === "pending" || o.status === "processing"
  ).length;
  const pendingDepositsCount = deposits.filter(
    (d) => d.status === "pending"
  ).length;
  const openTicketsCount = tickets.filter((t) => t.status === "open").length;

  const lowStockAlerts = products.flatMap((prod) =>
    prod.packages
      .filter((pkg) => pkg.is_active && pkg.fulfillment_mode !== "supplier_api")
      .map((pkg) => {
        const stock =
          pkg.fulfillment_mode === "vault" || prod.delivery_type === "digital_code"
            ? pkg.available_codes_count
            : pkg.manual_stock;
        return { prod, pkg, stock };
      })
      .filter(({ pkg, stock }) => stock <= pkg.low_stock_threshold)
  );

  const supplierHealth: { bulkepin: BulkEpinHealthInfo } = {
    bulkepin: !bulkEpinAdapter.isConfigured()
      ? {
          configured: false,
          ok: false,
          balanceUsd: null,
          currency: "USD",
          webhookConfigured: false,
          webhookEnabled: false,
          error: "BULKEPIN_API_KEY missing",
        }
      : bulkEpinBalRes && bulkEpinBalRes.ok
        ? {
            configured: true,
            ok: true,
            balanceUsd: bulkEpinBalRes.balanceUsd,
            currency: bulkEpinBalRes.currency,
            webhookConfigured: Boolean(bulkEpinBalRes.webhookConfigured),
            webhookEnabled: Boolean(bulkEpinBalRes.webhookEnabled),
          }
        : {
            configured: true,
            ok: false,
            balanceUsd: null,
            currency: "USD",
            webhookConfigured: false,
            webhookEnabled: false,
            error:
              (bulkEpinBalRes && !bulkEpinBalRes.ok && bulkEpinBalRes.error) ||
              "Connection failed",
          },
  };

  return {
    settings,
    categories,
    products,
    digitalCodes,
    orders,
    deposits,
    paymentMethods,
    users,
    tickets,
    messagesByTicket,
    auditLogs,
    envReadiness: {
      oxapayConfigured: isOxaPayConfigured(),
      bulkEpinConfigured: bulkEpinAdapter.isConfigured(),
      bulkEpinWebhookSecretConfigured: Boolean(
        (process.env.BULKEPIN_WEBHOOK_SECRET || "").trim()
      ),
    },
    supplierHealth,
    emailById: Object.fromEntries(emailById.entries()),
    analytics: {
      todaysDepositsUsd,
      totalRevenueUsd,
      netProfitUsd,
      pendingOrdersCount,
      pendingDepositsCount,
      openTicketsCount,
      totalUsersCount: users.length,
      lowStockAlerts: lowStockAlerts.map((x) => ({
        productNameAr: x.prod.name_ar,
        productNameEn: x.prod.name_en,
        packageLabel: x.pkg.label_en,
        stock: x.stock,
      })),
    },
  };
}
