import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { UserProfile } from "@/types/store";

export interface AuthContextResult {
  user: User | null;
  profile: UserProfile | null;
  hasVerifiedTotp: boolean;
  currentAal: "aal1" | "aal2";
}

export async function getAuthenticatedContext(): Promise<AuthContextResult> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      user: null,
      profile: null,
      hasVerifiedTotp: false,
      currentAal: "aal1",
    };
  }

  const [{ data: profileData }, { data: factorsData }, { data: aalData }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.auth.mfa.listFactors(),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    ]);

  const hasVerifiedTotp = Boolean(
    factorsData?.totp?.some((factor) => factor.status === "verified")
  );
  const currentAal =
    aalData?.currentLevel === "aal2" ? "aal2" : "aal1";

  const profile: UserProfile | null = profileData
    ? {
        id: profileData.id,
        email: profileData.email,
        full_name: profileData.full_name ?? "",
        telegram_username: profileData.telegram_username ?? "",
        avatar_url: profileData.avatar_url ?? "",
        role: profileData.role === "admin" ? "admin" : "customer",
        vip_tier: profileData.vip_tier ?? "standard",
        vip_discount_percent: Number(profileData.vip_discount_percent ?? 0),
        balance_usd: Number(profileData.balance_usd ?? 0),
        total_spent_usd: Number(profileData.total_spent_usd ?? 0),
        orders_count: Number(profileData.orders_count ?? 0),
        is_banned: Boolean(profileData.is_banned),
        created_at: profileData.created_at,
      }
    : null;

  return { user, profile, hasVerifiedTotp, currentAal };
}

export function isOwnerAdminEmail(email?: string | null): boolean {
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const targetEmail = (email || "").trim().toLowerCase();
  return Boolean(adminEmail && targetEmail && adminEmail === targetEmail);
}

export function isOfficialAdminContext(ctx: AuthContextResult): boolean {
  if (!ctx.user || !ctx.profile) return false;
  return ctx.profile.role === "admin" && !ctx.profile.is_banned;
}

export async function requireCustomerPage(nextPath: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx.user || !ctx.profile) {
    redirect(`/?auth=signin&next=${encodeURIComponent(nextPath)}`);
  }
  return ctx;
}

export async function requireAdminPage(allowPreMfa = false) {
  const ctx = await getAuthenticatedContext();
  if (!ctx.user || !ctx.profile) {
    redirect(`/?auth=signin&next=${encodeURIComponent("/admin")}`);
  }
  if (!isOfficialAdminContext(ctx)) {
    redirect("/");
  }
  if (!allowPreMfa && (!ctx.hasVerifiedTotp || ctx.currentAal !== "aal2")) {
    redirect("/admin/security");
  }
  return ctx;
}

export async function assertAdminAction(allowPreMfa = false) {
  const ctx = await getAuthenticatedContext();
  if (!isOfficialAdminContext(ctx)) {
    throw new Error("FORBIDDEN_ADMIN_ONLY");
  }
  if (!allowPreMfa && ctx.hasVerifiedTotp && ctx.currentAal !== "aal2") {
    throw new Error("ADMIN_MFA_REQUIRED");
  }
  if (!allowPreMfa && !ctx.hasVerifiedTotp) {
    throw new Error("ADMIN_MFA_SETUP_REQUIRED");
  }
  return ctx;
}
