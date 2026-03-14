import ShopManager from '@/app/(shop)/ShopManager';
import Footer from '@/components/Footer';

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ProductosPage({ searchParams }: PageProps) {
  return (
    <>
      <ShopManager searchParams={searchParams} />
      <Footer />
    </>
  );
}
