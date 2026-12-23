import crypto from "node:crypto";
import type {
  BulkEpinCatalogKind,
  BulkEpinOrderKind,
  SupplierAdapter,
  SupplierBalanceResult,
  SupplierCatalogEntry,
  SupplierFieldDescriptor,
  SupplierMetaConfig,
  SupplierNormalizedOrderStatus,
  SupplierOfferOption,
  SupplierOrderResult,
  SupplierQuoteResult,
} from "@/lib/suppliers/types";

const DEFAULT_BASE_URL = "https://bulkepin.com/api/public/v1";
const READ_TIMEOUT_MS = 12_000;
const WRITE_TIMEOUT_MS = 20_000;

function getApiBaseUrl(): string {
  const configured = (process.env.BULKEPIN_API_BASE_URL || "").trim();
  return (configured || DEFAULT_BASE_URL).replace(/\/+$/, "");
}

function getApiKey(): string {
  return (process.env.BULKEPIN_API_KEY || "").trim();
}

function getWebhookSecret(): string {
  return (process.env.BULKEPIN_WEBHOOK_SECRET || "").trim();
}

async function requestBulkEpin<T = Record<string, unknown>>(
  path: string,
  options?: {
    method?: "GET" | "POST" | "PUT";
    body?: unknown;
    timeoutMs?: number;
  }
): Promise<{
  ok: boolean;
  status: number;
  data: T | null;
  errorCode?: string;
  errorMessage?: string;
  networkOrTimeout?: boolean;
}> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      data: null,
      errorCode: "missing_api_key",
      errorMessage: "BULKEPIN_API_KEY is not configured.",
    };
  }

  const url = `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const method = options?.method || "GET";
  const timeoutMs = options?.timeoutMs ?? READ_TIMEOUT_MS;

  try {
    const res = await fetch(url, {
      method,
      headers: {
        "X-API-Key": apiKey,
        Accept: "application/json",
        ...(options?.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });

    const json = (await res.json().catch(() => null)) as
      | (T & {
          ok?: boolean;
          error?: string | { code?: string; message?: string };
          message?: string;
          code?: string;
        })
      | null;

    if (!res.ok || json?.ok === false) {
      const errObj =
        json?.error && typeof json.error === "object" ? json.error : null;
      const errCode =
        errObj?.code ||
        json?.code ||
        (typeof json?.error === "string" ? json.error : undefined) ||
        `http_${res.status}`;
      const errMsg =
        errObj?.message ||
        json?.message ||
        (typeof json?.error === "string" ? json.error : undefined) ||
        `HTTP ${res.status}`;
      return {
        ok: false,
        status: res.status,
        data: json,
        errorCode: errCode,
        errorMessage: errMsg,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: json,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    return {
      ok: false,
      status: 0,
      data: null,
      errorCode: "network_error",
      errorMessage: message,
      networkOrTimeout: true,
    };
  }
}

function normalizeStatus(raw: unknown): SupplierNormalizedOrderStatus {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "completed" || s === "success" || s === "delivered") return "completed";
  if (s === "processing" || s === "in_progress") return "processing";
  if (s === "failed" || s === "error") return "failed";
  if (s === "cancelled" || s === "canceled") return "cancelled";
  if (s === "refunded") return "refunded";
  return "pending";
}

function extractCodesFromOrder(order: Record<string, unknown> | null | undefined): string[] {
  if (!order) return [];
  const results: string[] = [];
  const seen = new Set<string>();

  const pushCode = (raw: string) => {
    const clean = raw.trim();
    if (clean.length >= 3 && !seen.has(clean)) {
      seen.add(clean);
      results.push(clean);
    }
  };

  const handleCandidateArray = (arr: unknown) => {
    if (!Array.isArray(arr)) return;
    for (const item of arr) {
      if (typeof item === "string") {
        pushCode(item);
      } else if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        const codePart =
          typeof rec.code === "string"
            ? rec.code
            : typeof rec.key === "string"
              ? rec.key
              : typeof rec.voucher === "string"
                ? rec.voucher
                : typeof rec.serial === "string"
                  ? rec.serial
                  : typeof rec.value === "string"
                    ? rec.value
                    : "";
        const pinPart =
          typeof rec.pin === "string"
            ? rec.pin
            : typeof rec.serial === "string" && rec.serial !== codePart
              ? rec.serial
              : "";
        if (codePart && pinPart) {
          pushCode(`${codePart} (PIN: ${pinPart})`);
        } else if (codePart) {
          pushCode(codePart);
        }
      }
    }
  };

  handleCandidateArray(order.codes);
  if (order.delivery && typeof order.delivery === "object") {
    const delivery = order.delivery as Record<string, unknown>;
    handleCandidateArray(delivery.codes);
    if (typeof delivery.code === "string") pushCode(delivery.code);
    if (typeof delivery.key === "string") pushCode(delivery.key);
  }

  return results;
}

function normalizeFields(rawFields: unknown): SupplierFieldDescriptor[] {
  if (!Array.isArray(rawFields)) return [];
  const out: SupplierFieldDescriptor[] = [];
  for (const f of rawFields) {
    if (!f || typeof f !== "object") continue;
    const obj = f as Record<string, unknown>;
    const key = String(obj.key || "").trim();
    if (!key) continue;

    let options: SupplierFieldDescriptor["options"] = undefined;
    if (Array.isArray(obj.options)) {
      const cleaned: Array<string | { label: string; value: string }> = [];
      for (const opt of obj.options) {
        if (typeof opt === "string" && opt.trim()) {
          cleaned.push(opt.trim());
        } else if (opt && typeof opt === "object") {
          const rec = opt as Record<string, unknown>;
          const val = String(rec.value ?? rec.label ?? "").trim();
          const lbl = String(rec.label ?? rec.value ?? "").trim();
          if (val) cleaned.push({ label: lbl || val, value: val });
        }
      }
      if (cleaned.length > 0) options = cleaned;
    }

    out.push({
      key,
      label: typeof obj.label === "string" ? obj.label : key,
      type: typeof obj.type === "string" ? obj.type : "text",
      required: obj.required !== false,
      ...(options ? { options } : {}),
    });
  }
  return out;
}

export function normalizeBulkEpinMeta(
  supplierProductId: string | null | undefined,
  rawMeta: unknown
): SupplierMetaConfig {
  const metaObj =
    rawMeta && typeof rawMeta === "object" && !Array.isArray(rawMeta)
      ? (rawMeta as Record<string, unknown>)
      : {};

  const kind = (typeof metaObj.kind === "string"
    ? metaObj.kind.trim()
    : "topups") as BulkEpinOrderKind;

  const productKey =
    (typeof metaObj.product_key === "string" && metaObj.product_key.trim()) ||
    (supplierProductId || "").trim() ||
    undefined;

  const paramsMap: Record<string, string> = {};
  if (metaObj.params_map && typeof metaObj.params_map === "object") {
    for (const [k, v] of Object.entries(
      metaObj.params_map as Record<string, unknown>
    )) {
      if (typeof v === "string" && v.trim()) {
        paramsMap[k] = v.trim();
      }
    }
  }

  const fixedParams: Record<string, unknown> = {};
  if (metaObj.fixed_params && typeof metaObj.fixed_params === "object") {
    Object.assign(fixedParams, metaObj.fixed_params as Record<string, unknown>);
  }

  return {
    kind,
    product_key: productKey,
    parent_id:
      typeof metaObj.parent_id === "string" || typeof metaObj.parent_id === "number"
        ? metaObj.parent_id
        : undefined,
    offer_name: typeof metaObj.offer_name === "string" ? metaObj.offer_name : undefined,
    params_map: paramsMap,
    fixed_params: fixedParams,
    title: typeof metaObj.title === "string" ? metaObj.title : undefined,
    required_fields: normalizeFields(metaObj.required_fields),
    note: typeof metaObj.note === "string" ? metaObj.note : undefined,
    markup_rule:
      metaObj.markup_rule && typeof metaObj.markup_rule === "object"
        ? {
            markup_type:
              (metaObj.markup_rule as Record<string, unknown>).markup_type ===
              "fixed"
                ? "fixed"
                : "percent",
            markup_value: Number(
              (metaObj.markup_rule as Record<string, unknown>).markup_value ?? 12
            ),
            rounding:
              (metaObj.markup_rule as Record<string, unknown>).rounding === "99"
                ? "99"
                : (metaObj.markup_rule as Record<string, unknown>).rounding ===
                    "95"
                  ? "95"
                  : "none",
          }
        : undefined,
  };
}

export function buildBulkEpinOrderParams(params: {
  meta: SupplierMetaConfig;
  targetInputs: Record<string, string>;
}): {
  ok: true;
  kind: BulkEpinOrderKind;
  productKey: string;
  orderParams: Record<string, unknown>;
} | { ok: false; error: string } {
  const kind = params.meta.kind || "topups";
  let productKey = (params.meta.product_key || "").trim();

  if (kind === "telegram-stars") productKey = productKey || "telegram-stars";
  if (kind === "telegram-premium") productKey = productKey || "telegram-premium";
  if (kind === "steam-topup") productKey = productKey || "steam-topup";

  if (!productKey) {
    return { ok: false, error: "Missing supplier_product_id / product_key" };
  }

  const inputs = params.targetInputs || {};
  const normalizedInputs: Record<string, string> = {};
  for (const [k, v] of Object.entries(inputs)) {
    const cleanVal = String(v ?? "").trim();
    if (cleanVal) {
      normalizedInputs[k.trim()] = cleanVal;
      normalizedInputs[k.trim().toLowerCase()] = cleanVal;
    }
  }

  const lookupInput = (...candidates: string[]): string | undefined => {
    for (const c of candidates) {
      if (normalizedInputs[c]) return normalizedInputs[c];
      if (normalizedInputs[c.toLowerCase()]) return normalizedInputs[c.toLowerCase()];
    }
    return undefined;
  };

  const orderParams: Record<string, unknown> = {
    ...(params.meta.fixed_params || {}),
  };

  // Explicit admin mapping takes precedence: { supplierParamKey: storeFieldKey }
  for (const [supplierKey, storeKey] of Object.entries(params.meta.params_map || {})) {
    const val = lookupInput(storeKey);
    if (val !== undefined) {
      orderParams[supplierKey] = val;
    }
  }

  // Fill required_fields declared on Bulk Epin offer metadata if still missing
  const requiredFields = params.meta.required_fields || [];
  const manualCollectedFields: Record<string, string> = {};

  for (const field of requiredFields) {
    if (orderParams[field.key] !== undefined && String(orderParams[field.key]).trim() !== "") {
      if (kind === "manual") {
        manualCollectedFields[field.key] = String(orderParams[field.key]);
      }
      continue;
    }
    const direct = lookupInput(field.key);
    const smart =
      direct ||
      (field.key.toLowerCase().includes("user") ||
      field.key.toLowerCase().includes("player") ||
      field.key.toLowerCase() === "uid" ||
      field.key.toLowerCase() === "id"
        ? lookupInput("player_id", "uid", "id", "userid", "user_id", "account", "username")
        : undefined) ||
      (field.key.toLowerCase().includes("server") ||
      field.key.toLowerCase().includes("zone")
        ? lookupInput("server", "zone_id", "zoneid", "server_id")
        : undefined) ||
      (field.key.toLowerCase().includes("telegram")
        ? lookupInput("telegram_username", "telegram", "username")
        : undefined) ||
      (field.key.toLowerCase().includes("steam")
        ? lookupInput("steamLogin", "steam_login", "username", "login")
        : undefined) ||
      (field.key.toLowerCase().includes("invite") || field.key.toLowerCase().includes("url")
        ? lookupInput("invite_url", "steam_profile", "profile_url", "url")
        : undefined);

    if (smart) {
      if (kind === "manual") {
        manualCollectedFields[field.key] = smart;
      } else {
        orderParams[field.key] = smart;
      }
    } else if (field.required !== false && kind !== "manual") {
      return {
        ok: false,
        error: `Missing required supplier parameter: ${field.key}`,
      };
    }
  }

  // Kind-specific structural validation per Bulk Epin spec
  if (kind === "telegram-stars") {
    const tgUser =
      (orderParams.telegram_username as string) ||
      lookupInput("telegram_username", "telegram", "username");
    const starsQtyRaw =
      orderParams.quantity ?? lookupInput("quantity", "stars", "amount");
    const starsQty = Number(starsQtyRaw);
    if (!tgUser) {
      return { ok: false, error: "Missing telegram_username for Telegram Stars" };
    }
    if (!Number.isFinite(starsQty) || starsQty < 50 || starsQty > 10000) {
      return { ok: false, error: "Invalid stars quantity (must be 50-10000)" };
    }
    orderParams.telegram_username = tgUser.replace(/^@/, "");
    orderParams.quantity = Math.floor(starsQty);
  } else if (kind === "telegram-premium") {
    const tgUser =
      (orderParams.telegram_username as string) ||
      lookupInput("telegram_username", "telegram", "username");
    const months = Number(orderParams.months ?? lookupInput("months"));
    if (!tgUser || ![3, 6, 12].includes(months)) {
      return {
        ok: false,
        error: "Invalid Telegram Premium params (require telegram_username + months 3/6/12)",
      };
    }
    orderParams.telegram_username = tgUser.replace(/^@/, "");
    orderParams.months = months;
  } else if (kind === "steam-topup") {
    const steamLogin =
      (orderParams.steamLogin as string) ||
      lookupInput("steamLogin", "steam_login", "username", "login");
    const currency = String(orderParams.currency || "USD").trim().toUpperCase();
    const amount = Number(orderParams.amount ?? lookupInput("amount"));
    if (!steamLogin || !Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "Invalid Steam topup parameters" };
    }
    orderParams.steamLogin = steamLogin;
    orderParams.currency = currency;
    orderParams.amount = amount;
  } else if (kind === "steam-gift") {
    const inviteUrl =
      (orderParams.invite_url as string) ||
      lookupInput("invite_url", "steam_profile", "profile_url", "url");
    const appId = Number(orderParams.app_id);
    const subId = Number(orderParams.sub_id);
    if (!inviteUrl || !Number.isFinite(appId) || !Number.isFinite(subId)) {
      return { ok: false, error: "Invalid Steam gift parameters (app_id/sub_id/invite_url)" };
    }
    orderParams.invite_url = inviteUrl;
    orderParams.app_id = appId;
    orderParams.sub_id = subId;
  } else if (kind === "manual") {
    const manualServiceId = String(orderParams.manual_service_id || productKey).trim();
    const manualProductId = String(
      orderParams.product_id || params.meta.parent_id || productKey
    ).trim();
    const existingFields =
      orderParams.fields && typeof orderParams.fields === "object"
        ? (orderParams.fields as Record<string, string>)
        : {};
    const fallbackRawInputs: Record<string, string> = {};
    if (Object.keys(manualCollectedFields).length === 0) {
      for (const [k, v] of Object.entries(inputs)) {
        if (String(v ?? "").trim()) fallbackRawInputs[k] = String(v).trim();
      }
    }
    return {
      ok: true,
      kind,
      productKey: manualServiceId,
      orderParams: {
        manual_service_id: manualServiceId,
        product_id: manualProductId,
        fields: {
          ...fallbackRawInputs,
          ...existingFields,
          ...manualCollectedFields,
        },
      },
    };
  } else if (kind === "topups") {
    // If no explicit fields metadata was stored, forward any safe non-empty store targetInputs
    if (Object.keys(orderParams).length === 0) {
      for (const [k, v] of Object.entries(inputs)) {
        const clean = String(v ?? "").trim();
        if (clean) {
          if (k === "player_id" || k === "uid") {
            orderParams.userid = clean;
          } else {
            orderParams[k] = clean;
          }
        }
      }
    }
  }

  return {
    ok: true,
    kind,
    productKey,
    orderParams,
  };
}

export function verifyBulkEpinSignature(
  rawBody: string,
  signatureHeader: string | null | undefined
): boolean {
  const secret = getWebhookSecret();
  if (!secret || !signatureHeader) return false;

  const trimmed = signatureHeader.trim();
  if (!trimmed.toLowerCase().startsWith("sha256=")) return false;
  const providedHex = trimmed.slice(7).trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(providedHex)) return false;

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const a = Buffer.from(providedHex, "hex");
  const b = Buffer.from(expectedHex, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function getBulkEpinWebhookStatus(): Promise<{
  ok: boolean;
  webhook: { id?: string; url?: string; enabled?: boolean; created_at?: string } | null;
}> {
  const res = await requestBulkEpin<{
    ok?: boolean;
    webhook?: { id?: string; url?: string; enabled?: boolean; created_at?: string } | null;
  }>("/webhook");
  if (!res.ok) return { ok: false, webhook: null };
  return { ok: true, webhook: res.data?.webhook ?? null };
}

export async function configureBulkEpinWebhook(url: string, enabled = true): Promise<{
  ok: boolean;
  secret?: string;
  webhook?: { id?: string; url?: string; enabled?: boolean } | null;
  error?: string;
}> {
  const res = await requestBulkEpin<{
    ok?: boolean;
    secret?: string;
    webhook?: { id?: string; url?: string; enabled?: boolean };
  }>("/webhook", {
    method: "PUT",
    body: { url, enabled },
  });
  if (!res.ok) {
    return { ok: false, error: res.errorMessage || "Failed configuring webhook" };
  }
  return {
    ok: true,
    secret: res.data?.secret,
    webhook: res.data?.webhook ?? null,
  };
}

export const bulkEpinAdapter: SupplierAdapter = {
  provider: "bulkepin",
  displayName: "Bulk Epin",

  isConfigured() {
    return Boolean(getApiKey());
  },

  async getBalance(): Promise<
    SupplierBalanceResult | { ok: false; error: string; httpStatus?: number }
  > {
    if (!this.isConfigured()) {
      return { ok: false, error: "BULKEPIN_API_KEY not configured", httpStatus: 503 };
    }

    const [balRes, hookRes] = await Promise.all([
      requestBulkEpin<{
        balance?: number;
        currency?: string;
        total_spent?: number;
        total_topped_up?: number;
      }>("/balance"),
      getBulkEpinWebhookStatus().catch(() => ({ ok: false, webhook: null })),
    ]);

    if (!balRes.ok || !balRes.data) {
      return {
        ok: false,
        error: balRes.errorMessage || "Failed fetching Bulk Epin balance",
        httpStatus: balRes.status,
      };
    }

    return {
      ok: true,
      provider: "bulkepin",
      balanceUsd: Number(balRes.data.balance ?? 0),
      currency: String(balRes.data.currency || "USD"),
      totalSpentUsd:
        balRes.data.total_spent !== undefined
          ? Number(balRes.data.total_spent)
          : undefined,
      totalToppedUpUsd:
        balRes.data.total_topped_up !== undefined
          ? Number(balRes.data.total_topped_up)
          : undefined,
      webhookConfigured: Boolean(hookRes.webhook),
      webhookEnabled: Boolean(hookRes.webhook?.enabled),
      webhookUrl: hookRes.webhook?.url ?? null,
    };
  },

  async listCatalog({ kind, search, limit = 60, offset = 0 }) {
    const qs = new URLSearchParams({
      kind,
      limit: String(Math.max(1, Math.min(200, limit))),
      offset: String(Math.max(0, offset)),
    });
    if (search?.trim()) qs.set("search", search.trim());

    const res = await requestBulkEpin<{
      items?: Array<Record<string, unknown>>;
      has_more?: boolean;
    }>(`/products?${qs.toString()}`);

    if (!res.ok || !res.data) {
      return {
        ok: false as const,
        error: res.errorMessage || "Failed loading Bulk Epin catalog",
        errorCode: res.errorCode,
        httpStatus: res.status,
      };
    }

    const rawItems = Array.isArray(res.data.items) ? res.data.items : [];
    const items: SupplierCatalogEntry[] = [];
    for (const item of rawItems) {
      const rawId =
        item.category_id ?? item.game_id ?? item.id ?? item.app_id ?? "";
      const id = String(rawId).trim();
      if (!id) continue;
      items.push({
        id,
        kind: (typeof item.kind === "string"
          ? item.kind
          : kind) as BulkEpinCatalogKind,
        name: String(item.name || id),
        note:
          typeof item.note === "string"
            ? item.note
            : typeof item.info === "string"
              ? item.info
              : null,
        region: typeof item.region === "string" ? item.region : null,
        platform: typeof item.platform === "string" ? item.platform : null,
        appid: typeof item.appid === "number" ? item.appid : null,
        imageUrl:
          typeof item.imageurl === "string" && item.imageurl.trim()
            ? item.imageurl.trim().startsWith("/")
              ? `https://bulkepin.com${item.imageurl.trim()}`
              : item.imageurl.trim()
            : null,
      });
    }

    return {
      ok: true as const,
      items,
      hasMore: Boolean(res.data.has_more),
    };
  },

  async listOffers({ kind, id }) {
    const qs = new URLSearchParams({ kind });
    if (id?.trim()) qs.set("id", id.trim());

    const res = await requestBulkEpin<Record<string, unknown>>(
      `/offers?${qs.toString()}`
    );

    if (!res.ok || !res.data) {
      return {
        ok: false as const,
        error: res.errorMessage || "Failed loading offers",
        errorCode: res.errorCode,
        httpStatus: res.status,
      };
    }

    const data = res.data;
    const topUi =
      data.ui && typeof data.ui === "object"
        ? normalizeFields((data.ui as Record<string, unknown>).fields)
        : [];

    if (kind === "telegram-stars") {
      const rate = Number(data.price_per_star_usd ?? 0);
      return {
        ok: true as const,
        offers: [50, 100, 250, 500, 1000, 2500].map((qty) => ({
          productKey: "telegram-stars",
          kind: "telegram-stars",
          name: `${qty} Telegram Stars`,
          priceUsd: Number((rate * qty).toFixed(4)),
          requiredFields: [
            {
              key: "telegram_username",
              label: "Telegram Username",
              type: "text",
              required: true,
            },
          ],
          fixedParams: { quantity: qty },
        })),
        rates: { price_per_star_usd: rate },
      };
    }

    if (kind === "telegram-premium") {
      const rawOffers = Array.isArray(data.offers) ? data.offers : [];
      return {
        ok: true as const,
        offers: rawOffers.map((o) => {
          const rec = o as Record<string, unknown>;
          const months = Number(rec.months || 3);
          return {
            productKey: "telegram-premium",
            kind: "telegram-premium",
            name: `Telegram Premium (${months} Months)`,
            priceUsd: Number(rec.price_usd ?? 0),
            requiredFields: [
              {
                key: "telegram_username",
                label: "Telegram Username",
                type: "text",
                required: true,
              },
            ],
            fixedParams: { months },
          } satisfies SupplierOfferOption;
        }),
      };
    }

    if (kind === "steam-topup") {
      return {
        ok: true as const,
        offers: [
          {
            productKey: "steam-topup",
            kind: "steam-topup",
            name: "Steam Wallet Top-Up (Variable USD)",
            priceUsd: 0,
            requiredFields: [
              {
                key: "steamLogin",
                label: "Steam Login",
                type: "text",
                required: true,
              },
              {
                key: "amount",
                label: "Amount (USD)",
                type: "number",
                required: true,
              },
            ],
            fixedParams: { currency: "USD" },
          },
        ],
        rates: data.rates,
      };
    }

    if (kind === "manual") {
      const svc = (data.service || data) as Record<string, unknown>;
      const fields = normalizeFields(svc.fields || data.fields || topUi);
      const serviceId = String(svc.id || id || "").trim();
      return {
        ok: true as const,
        offers: [
          {
            productKey: serviceId,
            kind: "manual",
            parentId: serviceId,
            name: String(svc.name || id || "Manual Service"),
            priceUsd: Number(svc.price_usd ?? data.price_usd ?? 0),
            requiredFields: fields,
            fixedParams: {
              manual_service_id: serviceId,
              product_id: serviceId,
            },
          },
        ],
        note: typeof svc.info === "string" ? svc.info : undefined,
      };
    }

    const rawOffers = Array.isArray(data.offers) ? data.offers : [];
    const offers: SupplierOfferOption[] = rawOffers.map((item) => {
      const rec = item as Record<string, unknown>;
      const offerUi =
        rec.ui && typeof rec.ui === "object"
          ? normalizeFields((rec.ui as Record<string, unknown>).fields)
          : [];
      const key = String(
        rec.offer_id ?? rec.card_id ?? rec.key_id ?? rec.sub_id ?? rec.id ?? ""
      ).trim();

      const fixedParams: Record<string, unknown> = {};
      if (kind === "steam-gift") {
        if (id) fixedParams.app_id = Number(id);
        if (rec.sub_id !== undefined) fixedParams.sub_id = Number(rec.sub_id);
        if (typeof rec.region === "string") fixedParams.region = rec.region;
      }

      const fields =
        offerUi.length > 0
          ? offerUi
          : topUi.length > 0
            ? topUi
            : kind === "steam-gift"
              ? [
                  {
                    key: "invite_url",
                    label: "Steam Profile / Friend Invite URL",
                    type: "text",
                    required: true,
                  },
                ]
              : [];

      return {
        productKey: key,
        kind,
        parentId: id,
        name: String(rec.name || key),
        priceUsd: Number(rec.price_usd ?? 0),
        stock: typeof rec.stock === "number" ? rec.stock : null,
        minQuantity:
          typeof rec.min_order_quantity === "number"
            ? rec.min_order_quantity
            : 1,
        maxQuantity:
          typeof rec.max_order_quantity === "number"
            ? rec.max_order_quantity
            : undefined,
        region: typeof rec.region === "string" ? rec.region : null,
        requiredFields: fields,
        fixedParams:
          Object.keys(fixedParams).length > 0 ? fixedParams : undefined,
      } satisfies SupplierOfferOption;
    });

    return {
      ok: true as const,
      offers,
    };
  },

  async getQuote(input): Promise<SupplierQuoteResult> {
    const res = await requestBulkEpin<{
      quote?: {
        total_usd?: number;
        unit_price_usd?: number;
        balance?: number;
        can_pay?: boolean;
      };
    }>("/quote", {
      method: "POST",
      timeoutMs: READ_TIMEOUT_MS,
      body: {
        kind: input.kind,
        product_key: input.productKey,
        quantity: input.quantity,
        params: input.params,
      },
    });

    if (!res.ok || !res.data?.quote) {
      return {
        ok: false,
        errorCode: res.errorCode,
        errorMessage: res.errorMessage || "Quote failed",
        httpStatus: res.status,
        raw: res.data,
      };
    }

    const q = res.data.quote;
    return {
      ok: true,
      totalUsd: Number(q.total_usd ?? 0),
      unitPriceUsd:
        q.unit_price_usd !== undefined ? Number(q.unit_price_usd) : undefined,
      balanceUsd: q.balance !== undefined ? Number(q.balance) : undefined,
      canPay: q.can_pay !== undefined ? Boolean(q.can_pay) : undefined,
      httpStatus: res.status,
      raw: res.data,
    };
  },

  async createOrder(input): Promise<SupplierOrderResult> {
    const res = await requestBulkEpin<{
      duplicate?: boolean;
      order?: Record<string, unknown>;
    }>("/orders", {
      method: "POST",
      timeoutMs: WRITE_TIMEOUT_MS,
      body: {
        kind: input.kind,
        product_key: input.productKey,
        ...(input.title ? { title: input.title } : {}),
        quantity: input.quantity,
        params: input.params,
        idempotency_key: input.idempotencyKey,
      },
    });

    if (!res.ok || !res.data?.order) {
      const ambiguous =
        Boolean(res.networkOrTimeout) || res.status === 0 || res.status >= 500;
      return {
        ok: false,
        ambiguous,
        codes: [],
        errorCode: res.errorCode,
        errorMessage: res.errorMessage || "Bulk Epin order failed",
        httpStatus: res.status,
        raw: res.data,
      };
    }

    const order = res.data.order;
    const status = normalizeStatus(order.status);
    const codes = extractCodesFromOrder(order);
    return {
      ok: true,
      supplierOrderId: String(order.id || ""),
      providerOrderId:
        order.provider_order_id !== undefined && order.provider_order_id !== null
          ? String(order.provider_order_id)
          : null,
      status,
      totalUsd: Number(order.total_usd ?? 0),
      codes,
      duplicate: Boolean(res.data.duplicate),
      errorMessage: typeof order.error === "string" ? order.error : undefined,
      httpStatus: res.status,
      raw: res.data,
    };
  },

  async getOrderStatus(supplierOrderId: string): Promise<SupplierOrderResult> {
    const safeId = encodeURIComponent(supplierOrderId.trim());
    const res = await requestBulkEpin<{ order?: Record<string, unknown> }>(
      `/orders/${safeId}`,
      {
        method: "GET",
        timeoutMs: READ_TIMEOUT_MS,
      }
    );

    if (!res.ok || !res.data?.order) {
      return {
        ok: false,
        ambiguous: Boolean(res.networkOrTimeout) || res.status >= 500,
        codes: [],
        errorCode: res.errorCode,
        errorMessage: res.errorMessage || "Failed reading supplier order status",
        httpStatus: res.status,
        raw: res.data,
      };
    }

    const order = res.data.order;
    const status = normalizeStatus(order.status);
    const codes = extractCodesFromOrder(order);
    return {
      ok: true,
      supplierOrderId: String(order.id || supplierOrderId),
      providerOrderId:
        order.provider_order_id !== undefined && order.provider_order_id !== null
          ? String(order.provider_order_id)
          : null,
      status,
      totalUsd:
        order.total_usd !== undefined ? Number(order.total_usd) : undefined,
      codes,
      errorMessage: typeof order.error === "string" ? order.error : undefined,
      httpStatus: res.status,
      raw: res.data,
    };
  },
};
