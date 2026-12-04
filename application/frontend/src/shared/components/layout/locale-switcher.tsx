'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { locales } from '@/common/i18n/config';
import { cn } from '@/common/utils/cn';

/** Swaps the locale segment and keeps the current page. */
export function LocaleSwitcher({ current }: { current: string }) {
  const pathname = usePathname();
  const rest = pathname.replace(/^\/(en|bn)(?=\/|$)/, '');

  return (
    <div className="flex items-center gap-1 rounded-md border p-1" role="group" aria-label="Language">
      {locales.map((locale) => (
        <Link
          key={locale}
          href={`/${locale}${rest}`}
          hrefLang={locale}
          className={cn(
            'rounded px-2 py-1 text-xs font-medium uppercase transition-colors',
            locale === current
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {locale}
        </Link>
      ))}
    </div>
  );
}
