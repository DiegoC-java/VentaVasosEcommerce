import { ShopReference } from './ShopReference';

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const revalidate = 3600; // Revalidar cada 1 hora

export default async function ShopPage({ searchParams }: PageProps) {
  return <ShopReference searchParams={searchParams} />;
}
