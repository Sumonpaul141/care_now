'use client';

import Link from 'next/link';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { useMyHospitalQuery } from '@/features/hospital/api/hospital.hooks';
import { HospitalStatusBadge } from '@/features/hospital/components/hospital-badges';
import {
  hospitalErrorMessage,
  isHospitalNoMembership,
} from '@/features/hospital/lib/errors';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { useDictionary, useLocale } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';

/** Role-aware hospital entry point for the profile page. */
export function HospitalEntryCard() {
  const { user, status } = useSession();

  if (status !== 'authenticated' || !user) return null;

  if (user.role === 'HOSPITAL_ADMIN' || user.role === 'HOSPITAL_STAFF') {
    return <HospitalConsoleCard />;
  }
  if (user.role === 'PUBLIC') {
    return <HospitalRegisterCard phoneVerified={user.phoneVerified} />;
  }
  return null;
}

function HospitalConsoleCard() {
  const { locale, dictionary } = useLocale();
  const { user } = useSession();
  const hospitalQuery = useMyHospitalQuery();

  if (hospitalQuery.isError && isHospitalNoMembership(hospitalQuery.error)) {
    return <HospitalRegisterCard phoneVerified={user?.phoneVerified ?? false} />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{dictionary.profile.hospital.title}</CardTitle>
        {hospitalQuery.data ? (
          <div className="flex flex-wrap items-center gap-2">
            <CardDescription className="text-foreground">
              {hospitalQuery.data.name}
            </CardDescription>
            <HospitalStatusBadge status={hospitalQuery.data.status} />
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        {hospitalQuery.isLoading ? (
          <p className="text-sm text-muted-foreground">{dictionary.common.loading}</p>
        ) : hospitalQuery.isError ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {hospitalErrorMessage(hospitalQuery.error, dictionary)}
            </p>
            <Button variant="outline" onClick={() => void hospitalQuery.refetch()}>
              {dictionary.common.retry}
            </Button>
          </div>
        ) : (
          <Button asChild>
            <Link href={localeHref(locale, routes.hospital.root)}>
              {dictionary.profile.hospital.openConsole}
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function HospitalRegisterCard({ phoneVerified }: { phoneVerified: boolean }) {
  const { locale, dictionary } = useLocale();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{dictionary.profile.hospital.registerTitle}</CardTitle>
        <CardDescription>{dictionary.profile.hospital.registerDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        {phoneVerified ? (
          <Button asChild>
            <Link href={localeHref(locale, routes.hospital.onboarding)}>
              {dictionary.profile.hospital.register}
            </Link>
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">
            {dictionary.profile.hospital.verifyFirst}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
