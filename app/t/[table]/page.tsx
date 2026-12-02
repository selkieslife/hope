import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { allTables, tableById } from '@/lib/content';
import { QrLanding } from '@/components/QrLanding';

/** A redirect hop for printed QR codes, not a page: keep it out of search. */
export const metadata: Metadata = { robots: { index: false, follow: true } };


export const dynamicParams = false;

export function generateStaticParams() {
  return allTables().map((t) => ({ table: t.id }));
}

/**
 * A table QR.
 *
 * Points at the table, never at the country, so the country on table 07 can
 * be rotated from content/links.ts without reprinting anything.
 */
export default async function TableQr({
  params,
}: {
  params: Promise<{ table: string }>;
}) {
  const { table } = await params;
  const record = tableById(table);
  if (!record) notFound();

  return (
    <QrLanding
      to={`/world/${record.country}/`}
      table={record.id}
      label={`Table ${record.id}`}
      placement="table"
      qrRef={record.id}
    />
  );
}
