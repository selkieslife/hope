import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { allProducts, productBySlug } from '@/lib/content';
import { QrLanding } from '@/components/QrLanding';

/** A redirect hop for printed QR codes, not a page: keep it out of search. */
export const metadata: Metadata = { robots: { index: false, follow: true } };


export const dynamicParams = false;

export function generateStaticParams() {
  return allProducts().map((p) => ({ item: p.slug }));
}

/** A name-tag QR, beside the thing itself on the counter. */
export default async function ItemQr({
  params,
}: {
  params: Promise<{ item: string }>;
}) {
  const { item } = await params;
  const product = productBySlug(item);
  if (!product) notFound();

  return <QrLanding to={`/menu/${product.slug}/`} label={product.name} placement="tag" qrRef={product.slug} />;
}
