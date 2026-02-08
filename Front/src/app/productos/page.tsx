import ShopManager from '@/app/(shop)/ShopManager';

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ProductosPage({ searchParams }: PageProps) {
  return <ShopManager searchParams={searchParams} />;
}
