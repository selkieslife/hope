import type { Metadata } from 'next';
import './globals.css';
import { BusinessSchema, Footer, Masthead, StickyBar } from '@/components/Chrome';
import { modeBootstrapScript } from '@/lib/mode';
import { consentBootstrapScript } from '@/lib/analytics/consent';
import { AnalyticsRoot } from '@/components/analytics/AnalyticsRoot';
import { site } from '@/lib/site';
import { StickyGate } from '@/components/StickyGate';
import { defaultOgImage } from '@/lib/seo';

export const metadata: Metadata = {
  // Resolves every page's relative canonical and image URL against www.
  metadataBase: new URL(site.url),
  title: site.titleSuffix,
  description: site.oneLiner,
  // Fallback only (404, QR hops); every real page sets its own via pageMeta.
  openGraph: {
    title: site.titleSuffix,
    description: site.oneLiner,
    siteName: 'Selkie’s Café & Bakery',
    locale: 'en_IN',
    type: 'website',
    images: [defaultOgImage],
  },
  twitter: { card: 'summary_large_image', images: [defaultOgImage.url] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Sets data-mode before first paint, so a guest who scans a table
            never sees the outside-mode layout flash first. */}
        <script dangerouslySetInnerHTML={{ __html: modeBootstrapScript }} />
        {/* Default-denied consent, and GTM only for a stored "yes" on an
            allowed host. Must stay after the mode script (site_mode reads
            data-mode) and before anything else that could talk to Google. */}
        <script dangerouslySetInnerHTML={{ __html: consentBootstrapScript() }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Karla:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <BusinessSchema />
      </head>
      <body>
        <Masthead />
        <main>{children}</main>
        <Footer />
        <StickyGate>
          <StickyBar />
        </StickyGate>
        <AnalyticsRoot />
      </body>
    </html>
  );
}
