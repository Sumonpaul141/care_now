'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { PageLoader } from '@/shared/components/feedback/page-loader';
import { useLocale } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';

/**
 * Client-side guard. Tokens live in the browser, so the check runs after the
 * session provider finishes restoring them and then redirects to login with a
 * `next` path back to the requested page.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const { locale } = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (status !== 'unauthenticated') return;
    const next = pathname ? `?next=${encodeURIComponent(pathname)}` : '';
    router.replace(`${localeHref(locale, routes.login)}${next}`);
  }, [locale, pathname, router, status]);

  if (status !== 'authenticated') {
    return (
      <div className="mx-auto w-full max-w-5xl px-6 py-20">
        <PageLoader />
      </div>
    );
  }

  return <>{children}</>;
}
