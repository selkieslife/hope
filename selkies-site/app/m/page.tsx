import { QrLanding } from '@/components/QrLanding';

/**
 * The menu-card QR.
 *
 * Opens the craving view, because someone holding a menu card is deciding
 * what to order rather than browsing the world.
 */
export default function MenuQr() {
  return <QrLanding to="/menu/?view=craving" label="The World Menu" />;
}
