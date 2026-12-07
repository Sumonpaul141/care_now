'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { Button } from '@/shared/components/ui/button';
import { LocaleSwitcher } from '@/shared/components/layout/locale-switcher';
import { useDictionary, useLocale } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';

export function SiteHeader() {
  const { locale, dictionary } = useLocale();
  const { user, status, signOut } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  async function handleSignOut(): Promise<void> {
    await signOut();
    router.push(localeHref(locale, routes.home));
  }

  const isHospitalRole =
    user?.role === 'HOSPITAL_ADMIN' || user?.role === 'HOSPITAL_STAFF';
  const isPlatformAdmin = user?.role === 'PLATFORM_ADMIN';
  const adminHref = localeHref(locale, routes.admin.root);
  const onAdminPanel = pathname.startsWith(adminHref);
  const hospitalConsoleHref = localeHref(locale, routes.hospital.root);
  const onHospitalConsole = pathname.startsWith(hospitalConsoleHref);
  const showHospitalLink =
    Boolean(user) && (isHospitalRole || user?.role === 'PUBLIC') && !onHospitalConsole;
  const hospitalHref = isHospitalRole
    ? hospitalConsoleHref
    : localeHref(locale, routes.hospital.onboarding);

  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
        <Link href={localeHref(locale, routes.home)} className="text-lg font-semibold">
          {dictionary.app.name}
        </Link>

        <nav className="flex flex-wrap items-center gap-2">
          <Link
            href={localeHref(locale, routes.search.root)}
            className="rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground"
          >
            {dictionary.nav.search}
          </Link>

          {status === 'loading' ? (
            <span
              className="h-4 w-16 animate-pulse rounded bg-muted"
              aria-label={dictionary.common.loading}
            />
          ) : user ? (
            <>
              {isPlatformAdmin && !onAdminPanel ? (
                <Link
                  href={adminHref}
                  className="rounded-md px-2 py-1 text-sm font-medium text-primary hover:text-primary/80"
                >
                  {dictionary.nav.adminPanel}
                </Link>
              ) : null}
              {showHospitalLink ? (
                <Link
                  href={hospitalHref}
                  className="rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground"
                >
                  {isHospitalRole
                    ? dictionary.hospital.console
                    : dictionary.nav.registerHospital}
                </Link>
              ) : null}
              <Link
                href={localeHref(locale, routes.profile)}
                className="max-w-40 truncate rounded-md px-2 py-1 text-sm font-medium hover:text-primary"
              >
                {user.fullName}
              </Link>
              <Button variant="ghost" size="sm" onClick={() => void handleSignOut()}>
                {dictionary.nav.logout}
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href={localeHref(locale, routes.login)}>{dictionary.nav.login}</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href={localeHref(locale, routes.register)}>{dictionary.nav.register}</Link>
              </Button>
            </>
          )}

          <LocaleSwitcher current={locale} />
        </nav>
      </div>
    </header>
  );
}
