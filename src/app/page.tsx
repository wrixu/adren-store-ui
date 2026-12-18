import { getPublicCatalog } from "@/lib/data/storefront";
import { StorefrontClient } from "@/components/store/StorefrontClient";

export default async function HomePage() {
  const { categories, products, liveDispatches } = await getPublicCatalog();

  return (
    <StorefrontClient
      categories={categories}
      products={products}
      liveDispatches={liveDispatches}
    />
  );
}
