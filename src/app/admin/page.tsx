import { requireAdminPage } from "@/lib/auth/guards";
import { getAdminDashboardData } from "@/lib/data/admin";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

const VALID_TABS = [
  "overview",
  "orders",
  "finance",
  "catalog",
  "vault",
  "users",
  "settings",
] as const;

type AdminTab = (typeof VALID_TABS)[number];

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const ctx = await requireAdminPage();
  const [data, params] = await Promise.all([
    getAdminDashboardData(),
    searchParams,
  ]);
  const initialTab: AdminTab = VALID_TABS.includes(params.tab as AdminTab)
    ? (params.tab as AdminTab)
    : "overview";

  return (
    <AdminDashboardClient
      data={data}
      initialTab={initialTab}
      currentUserId={ctx.user!.id}
    />
  );
}
