import type { Metadata } from 'next';
import { QrLanding } from '@/components/QrLanding';

/** A redirect hop for printed QR codes, not a page: keep it out of search. */
export const metadata: Metadata = { robots: { index: false, follow: true } };


/**
 * The menu-card QR.
 *
 * Opens the craving view, because someone holding a menu card is deciding
 * what to order rather than browsing the world.
 */
export default function MenuQr() {
  return <QrLanding to="/menu/?view=craving" label="The World Menu" placement="menu" />;
}
