import type {
  SupplierFieldDescriptor,
  SupplierMarkupRule,
} from "@/lib/suppliers/types";
import type { ProductCustomField } from "@/types/store";

export const DEFAULT_MARKUP_RULE: SupplierMarkupRule = {
  markup_type: "percent",
  markup_value: 12,
  rounding: "none",
};

export function computeMarkedUpPrice(
  costUsd: number,
  rule: SupplierMarkupRule
): number {
  const safeCost = Math.max(0, Number(costUsd || 0));
  if (safeCost <= 0) return 0;

  const val = Math.max(0, Number(rule.markup_value || 0));
  const raw =
    rule.markup_type === "fixed"
      ? safeCost + val
      : safeCost * (1 + val / 100);

  const minFloor = safeCost < 0.2 ? safeCost + 0.005 : safeCost + 0.01;
  const target = Math.max(minFloor, raw);

  if (rule.rounding === "99" || rule.rounding === "95") {
    const suffix = rule.rounding === "99" ? 0.99 : 0.95;
    const base = Math.floor(target) + suffix;
    if (base >= target && base > safeCost) {
      return Number(base.toFixed(2));
    }
    if (base > safeCost + 0.01 && target - base <= 0.15) {
      return Number(base.toFixed(2));
    }
    return Number((Math.floor(target) + 1 + suffix).toFixed(2));
  }

  if (safeCost < 0.1) {
    return Number(target.toFixed(4));
  }
  return Number(target.toFixed(2));
}

export function extractAutoSearchKeyword(productNameEn: string): string {
  const cleaned = (productNameEn || "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[—–-].*$/, " ")
    .replace(/\b(auto|direct|global|mena|us|eu|ae|uc|diamonds|tokens|top[- ]?up|gift\s*card|store|pass|subscription|private|individual)\b/gi, " ")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";
  return cleaned.split(" ").slice(0, 3).join(" ");
}

export function mapSupplierFieldsToStoreFields(
  fields: SupplierFieldDescriptor[]
): {
  customFields: ProductCustomField[];
  paramsMap: Record<string, string>;
} {
  const customFields: ProductCustomField[] = [];
  const paramsMap: Record<string, string> = {};
  const seenStoreKeys = new Set<string>();

  for (const field of fields) {
    const rawKey = field.key.trim();
    const lower = rawKey.toLowerCase();
    if (!rawKey) continue;

    let storeKey = rawKey;
    let labelAr = field.label || rawKey;
    let labelEn = field.label || rawKey;
    let placeholder = "";

    if (
      lower === "userid" ||
      lower === "user_id" ||
      lower === "player_id" ||
      lower === "playerid" ||
      lower === "uid" ||
      lower === "id"
    ) {
      storeKey = "player_id";
      labelAr = "معرّف اللاعب / الحساب (ID)";
      labelEn = "Player / User ID";
      placeholder = "e.g. 5123456789";
    } else if (lower.includes("bigo")) {
      storeKey = "bigo_id";
      labelAr = "معرّف بيجو لايف (Bigo ID)";
      labelEn = "Bigo ID";
      placeholder = "e.g. 123456789";
    } else if (
      lower === "zoneid" ||
      lower === "zone_id" ||
      lower === "server" ||
      lower === "server_id" ||
      lower === "serverid"
    ) {
      storeKey = "server_id";
      labelAr = "السيرفر / المنطقة (Server/Zone)";
      labelEn = "Server / Zone ID";
      placeholder = "e.g. 1234";
    } else if (lower.includes("telegram")) {
      storeKey = "telegram_username";
      labelAr = "معرّف تيليجرام (@username)";
      labelEn = "Telegram Username";
      placeholder = "@username";
    } else if (lower.includes("steam") && lower.includes("login")) {
      storeKey = "steamLogin";
      labelAr = "اسم تسجيل الدخول في ستيم (Steam Login)";
      labelEn = "Steam Login";
      placeholder = "steam_username";
    } else if (lower.includes("invite") || lower.includes("url")) {
      storeKey = "invite_url";
      labelAr = "رابط دعوة الصداقة في ستيم";
      labelEn = "Steam Friend Invite URL";
      placeholder = "https://s.team/p/...";
    } else if (lower.includes("email")) {
      storeKey = "email";
      labelAr = "البريد الإلكتروني";
      labelEn = "Email Address";
      placeholder = "name@example.com";
    }

    paramsMap[rawKey] = storeKey;
    if (!seenStoreKeys.has(storeKey)) {
      seenStoreKeys.add(storeKey);
      const isSelect =
        field.type === "select" &&
        Array.isArray(field.options) &&
        field.options.length > 0;
      customFields.push({
        key: storeKey,
        label_ar: labelAr,
        label_en: labelEn,
        placeholder: isSelect ? "" : placeholder,
        required: field.required !== false,
        type: isSelect ? "select" : field.type === "number" ? "number" : "text",
        ...(isSelect ? { options: field.options } : {}),
      });
    }
  }

  return { customFields, paramsMap };
}
