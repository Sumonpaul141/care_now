'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { useMyHospitalQuery } from '@/features/hospital/api/hospital.hooks';
import { HospitalStatusBadge } from '@/features/hospital/components/hospital-badges';
import {
  hospitalErrorMessage,
  isHospitalNoMembership,
} from '@/features/hospital/lib/errors';
import { PageLoader } from '@/shared/components/feedback/page-loader';
import { SiteFooter } from '@/shared/components/layout/site-footer';
import { SiteHeader } from '@/shared/components/layout/site-header';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { useDictionary, useLocale } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';

interface NavItem {
  href: string;
  label: string;
  adminOnly?: boolean;
}

export function HospitalShell({ children }: { children: React.ReactNode }) {
  const { locale, dictionary } = useLocale();
  const { user } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const hospitalQuery = useMyHospitalQuery();

  const onboardingHref = localeHref(locale, routes.hospital.onboarding);
  const rootHref = localeHref(locale, routes.hospital.root);
  const onOnboarding = pathname === onboardingHref;
  const scopeForbidden = isHospitalNoMembership(hospitalQuery.error);
  const isAdmin = user?.role === 'HOSPITAL_ADMIN';

  useEffect(() => {
    if (hospitalQuery.isLoading) return;
    if (onOnboarding && hospitalQuery.data) {
      router.replace(rootHref);
      return;
    }
    if (!onOnboarding && scopeForbidden) {
      router.replace(onboardingHref);
    }
  }, [
    hospitalQuery.data,
    hospitalQuery.isLoading,
    onOnboarding,
    onboardingHref,
    rootHref,
    router,
    scopeForbidden,
  ]);

  let content: React.ReactNode;

  if (hospitalQuery.isLoading) {
    content = <PageLoader />;
  } else if (onOnboarding) {
    // Wait for the redirect when a membership already exists.
    content = hospitalQuery.data ? <PageLoader /> : children;
  } else if (scopeForbidden) {
    content = <PageLoader />;
  } else if (hospitalQuery.isError) {
    content = (
      <Card className="mx-auto max-w-xl">
        <CardContent className="space-y-4 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            {hospitalErrorMessage(hospitalQuery.error, dictionary)}
          </p>
          <Button variant="outline" onClick={() => void hospitalQuery.refetch()}>
            {dictionary.common.retry}
          </Button>
        </CardContent>
      </Card>
    );
  } else if (!hospitalQuery.data) {
    content = null;
  } else {
    const hospital = hospitalQuery.data;
    const navItems: NavItem[] = [
      { href: rootHref, label: dictionary.hospital.nav.overview },
      {
        href: localeHref(locale, routes.hospital.units),
        label: dictionary.hospital.nav.units,
      },
      {
        href: localeHref(locale, routes.hospital.staff),
        label: dictionary.hospital.nav.staff,
        adminOnly: true,
      },
      {
        href: localeHref(locale, routes.hospital.profile),
        label: dictionary.hospital.nav.profile,
        adminOnly: true,
      },
    ].filter((item) => !item.adminOnly || isAdmin);

    content = (
      <>
        <div className="border-b bg-muted/30">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {dictionary.hospital.console}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight">{hospital.name}</h1>
                <HospitalStatusBadge status={hospital.status} />
              </div>
            </div>
            <nav className="flex flex-wrap gap-1">
              {navItems.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== rootHref && pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={
                      active
                        ? 'rounded-md bg-background px-3 py-1.5 text-sm font-medium shadow-sm'
                        : 'rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground'
                    }
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
        <div className="mx-auto w-full max-w-6xl px-6 py-8">{children}</div>
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{content}</main>
      <SiteFooter />
    </div>
  );
}
