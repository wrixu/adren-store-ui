import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireCustomerPage } from "@/lib/auth/guards";
import { AccountClient } from "@/components/account/AccountClient";
import type { ApiKeyRecord } from "@/types/store";

export default async function AccountPage() {
  const ctx = await requireCustomerPage("/account");
  const supabase = await createServerSupabaseClient();

  const { data: keys } = await supabase
    .from("api_keys")
    .select("id, label, key_prefix, is_active, last_used_at, created_at")
    .eq("user_id", ctx.user!.id)
    .order("created_at", { ascending: false });

  const apiKeys: ApiKeyRecord[] = (keys ?? []).map((k) => ({
    id: k.id,
    label: k.label,
    key_prefix: k.key_prefix,
    is_active: Boolean(k.is_active),
    last_used_at: k.last_used_at,
    created_at: k.created_at,
  }));

  return (
    <AccountClient
      apiKeys={apiKeys}
      hasVerifiedTotp={ctx.hasVerifiedTotp}
    />
  );
}
