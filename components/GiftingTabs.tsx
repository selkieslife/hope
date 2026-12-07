import Link from 'next/link';

/**
 * Three pages, one tap apart.
 *
 * Corporate gifting and event supply are separate pages so each can be
 * forwarded with its own preview, but a buyer who lands on the wrong one
 * should not have to go back to the nav to find the right one.
 */
export function GiftingTabs({
  current,
}: {
  current: 'corporate' | 'events' | 'snack-boxes';
}) {
  const tabs = [
    { href: '/gifting/corporate', label: 'Corporate gifting', key: 'corporate' },
    { href: '/gifting/office-snack-boxes', label: 'Office snack boxes', key: 'snack-boxes' },
    { href: '/gifting/events', label: 'Weddings & events', key: 'events' },
  ] as const;

  return (
    <nav className="views" aria-label="Gifting and catering">
      {tabs.map((tab) => {
        const active = tab.key === current;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            style={{
              padding: '0.55rem 1.2rem',
              fontSize: '0.9rem',
              textDecoration: 'none',
              background: active ? 'var(--ink)' : 'transparent',
              color: active ? 'var(--cream)' : 'var(--ink)',
            }}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
