'use client';

import { ShopReference } from '@/app/(shop)/ShopReference';

export const revalidate = 3600; // Revalidar cada 1 hora

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: PageProps) {
  return <ShopReference searchParams={searchParams} />;
}
