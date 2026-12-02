/**
 * Analytics configuration, read once at build time.
 *
 * All values are public by nature (a GTM container id is visible in any page
 * source), so they use NEXT_PUBLIC_*. Nothing secret belongs here. A missing
 * or malformed id leaves analytics completely off: no consent bar, no GTM, no
 * dataLayer events. That is the fail-safe state, and the state of every local
 * build and Vercel preview unless someone deliberately configures otherwise.
 */

export interface AnalyticsConfig {
  enabled: boolean;
  gtmId: string | null;
  /** Hostnames allowed to send. Previews on *.vercel.app are excluded. */
  hosts: string[];
  /** GTM environment snippet parameters (staging container environment). */
  gtmAuth: string | null;
  gtmPreview: string | null;
  /** Why analytics is off, for the docs and the debug overlay. */
  reason: string;
}

const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/;
const DEFAULT_HOSTS = ['www.selkies.in', 'selkies.in'];

export function readConfig(env: Record<string, string | undefined>): AnalyticsConfig {
  const rawId = (env.NEXT_PUBLIC_GTM_ID ?? '').trim();
  const gtmId = GTM_ID.test(rawId) ? rawId : null;

  const hosts = (env.NEXT_PUBLIC_ANALYTICS_HOSTS ?? '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  const auth = (env.NEXT_PUBLIC_GTM_ENV_AUTH ?? '').trim();
  const preview = (env.NEXT_PUBLIC_GTM_ENV_PREVIEW ?? '').trim();
  const envOk = (auth === '' && preview === '') || (/^[\w-]+$/.test(auth) && /^env-\d+$/.test(preview));

  // On Vercel, only the production deployment sends unless explicitly opted
  // in (for a staging GTM environment). Elsewhere VERCEL_ENV is unset.
  const vercelEnv = (env.NEXT_PUBLIC_VERCEL_ENV ?? '').trim();
  const allowNonProd = env.NEXT_PUBLIC_ANALYTICS_ALLOW_NON_PRODUCTION === 'true';
  const envAllowed = vercelEnv === '' || vercelEnv === 'production' || allowNonProd;

  let reason = 'enabled';
  if (!rawId) reason = 'NEXT_PUBLIC_GTM_ID is not set';
  else if (!gtmId) reason = 'NEXT_PUBLIC_GTM_ID is malformed';
  else if (!envOk) reason = 'GTM environment auth/preview are incomplete or malformed';
  else if (!envAllowed) reason = `Vercel environment "${vercelEnv}" is not production`;

  return {
    enabled: reason === 'enabled',
    gtmId,
    hosts: hosts.length ? hosts : DEFAULT_HOSTS,
    gtmAuth: envOk && auth ? auth : null,
    gtmPreview: envOk && preview ? preview : null,
    reason,
  };
}

/**
 * Next inlines NEXT_PUBLIC_* only when referenced literally, so the object is
 * spelled out rather than passing process.env through.
 */
export const analyticsConfig: AnalyticsConfig = readConfig({
  NEXT_PUBLIC_GTM_ID: process.env.NEXT_PUBLIC_GTM_ID,
  NEXT_PUBLIC_ANALYTICS_HOSTS: process.env.NEXT_PUBLIC_ANALYTICS_HOSTS,
  NEXT_PUBLIC_GTM_ENV_AUTH: process.env.NEXT_PUBLIC_GTM_ENV_AUTH,
  NEXT_PUBLIC_GTM_ENV_PREVIEW: process.env.NEXT_PUBLIC_GTM_ENV_PREVIEW,
  NEXT_PUBLIC_VERCEL_ENV: process.env.NEXT_PUBLIC_VERCEL_ENV,
  NEXT_PUBLIC_ANALYTICS_ALLOW_NON_PRODUCTION: process.env.NEXT_PUBLIC_ANALYTICS_ALLOW_NON_PRODUCTION,
});

export function hostAllowed(config: AnalyticsConfig, hostname: string): boolean {
  return config.hosts.includes(hostname.toLowerCase());
}

/** The GTM loader URL for this config. */
export function gtmScriptUrl(config: AnalyticsConfig): string | null {
  if (!config.gtmId) return null;
  let url = `https://www.googletagmanager.com/gtm.js?id=${config.gtmId}`;
  if (config.gtmAuth && config.gtmPreview) {
    url += `&gtm_auth=${config.gtmAuth}&gtm_preview=${config.gtmPreview}&gtm_cookies_win=x`;
  }
  return url;
}
