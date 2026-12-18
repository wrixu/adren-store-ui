import { getPublicCatalog } from "@/lib/data/storefront";
import { LeaderboardClient } from "@/components/leaderboard/LeaderboardClient";

export default async function LeaderboardPage() {
  const { topBuyers } = await getPublicCatalog();
  return <LeaderboardClient buyers={topBuyers} />;
}
