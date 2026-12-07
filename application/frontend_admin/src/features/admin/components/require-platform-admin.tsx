'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { PageLoader } from '@/shared/components/feedback/page-loader';
import { useLocale } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';

/** Restricts the admin route group to platform administrators. */
export function RequirePlatformAdmin({ children }: { children: React.ReactNode }) {
  const { status, user } = useSession();
  const { locale } = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const isAdmin = user?.role === 'PLATFORM_ADMIN';
  const unauthorized = status === 'authenticated' && !isAdmin;

  useEffect(() => {
    if (!unauthorized) return;
    const loginHref = localeHref(locale, routes.login);
    router.replace(`${loginHref}?next=${encodeURIComponent(pathname)}`);
  }, [locale, pathname, router, unauthorized]);

  if (status === 'loading' || unauthorized) return <PageLoader />;
  if (!isAdmin) return <PageLoader />;

  return <>{children}</>;
}
