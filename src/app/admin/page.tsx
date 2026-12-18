import { requireAdminPage } from "@/lib/auth/guards";
import { getAdminDashboardData } from "@/lib/data/admin";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export default async function AdminPage() {
  await requireAdminPage();
  const data = await getAdminDashboardData();
  return <AdminDashboardClient data={data} />;
}
