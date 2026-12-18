import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireAdminPage } from "@/lib/auth/guards";
import { AdminSecurityClient } from "@/components/admin/AdminSecurityClient";

export default async function AdminSecurityPage() {
  const ctx = await requireAdminPage(true);
  const supabase = await createServerSupabaseClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const verifiedFactor = factors?.totp?.find((f) => f.status === "verified");

  return (
    <AdminSecurityClient
      hasVerifiedTotp={ctx.hasVerifiedTotp}
      verifiedFactorId={verifiedFactor?.id ?? null}
      currentAal={ctx.currentAal}
    />
  );
}
