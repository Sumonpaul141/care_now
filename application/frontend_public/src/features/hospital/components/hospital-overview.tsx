'use client';

import Link from 'next/link';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { useCareUnitsQuery, useMyHospitalQuery } from '@/features/hospital/api/hospital.hooks';
import { HospitalStatusBadge } from '@/features/hospital/components/hospital-badges';
import { FormAlert } from '@/shared/components/feedback/form-alert';
import { PageLoader } from '@/shared/components/feedback/page-loader';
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

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border bg-background p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

export function HospitalOverview() {
  const { locale, dictionary } = useLocale();
  const { user } = useSession();
  const hospitalQuery = useMyHospitalQuery();
  const hospital = hospitalQuery.data;
  const unitsQuery = useCareUnitsQuery(hospital?.id);

  if (hospitalQuery.isLoading || !hospital) return <PageLoader />;

  const isAdmin = user?.role === 'HOSPITAL_ADMIN';
  const units = unitsQuery.data ?? [];
  const totals = units.reduce(
    (acc, unit) => ({
      beds: acc.beds + unit.totalBeds,
      available: acc.available + unit.availableBeds,
      holds: acc.holds + unit.activeHolds,
    }),
    { beds: 0, available: 0, holds: 0 },
  );

  const notice =
    hospital.status === 'PENDING'
      ? dictionary.hospital.overview.pendingNotice
      : hospital.status === 'REJECTED'
        ? dictionary.hospital.overview.rejectedNotice
        : hospital.status === 'SUSPENDED'
          ? dictionary.hospital.overview.suspendedNotice
          : hospital.profileReviewRequired
            ? dictionary.hospital.overview.reviewNotice
            : null;

  const noticeTone =
    hospital.status === 'VERIFIED' && hospital.profileReviewRequired ? 'info' : 'error';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dictionary.hospital.overview.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {dictionary.hospital.overview.description}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href={localeHref(locale, routes.hospital.units)}>
              {dictionary.hospital.overview.manageUnits}
            </Link>
          </Button>
          {isAdmin ? (
            <>
              <Button variant="outline" asChild>
                <Link href={localeHref(locale, routes.hospital.staff)}>
                  {dictionary.hospital.overview.manageStaff}
                </Link>
              </Button>
              <Button asChild>
                <Link href={localeHref(locale, routes.hospital.profile)}>
                  {dictionary.hospital.overview.editProfile}
                </Link>
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {notice ? <FormAlert tone={noticeTone}>{notice}</FormAlert> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={dictionary.hospital.overview.stats.units} value={units.length} />
        <Stat label={dictionary.hospital.overview.stats.beds} value={totals.beds} />
        <Stat label={dictionary.hospital.overview.stats.available} value={totals.available} />
        <Stat label={dictionary.hospital.overview.stats.holds} value={totals.holds} />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-lg">{hospital.name}</CardTitle>
          <HospitalStatusBadge status={hospital.status} />
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <Detail
              label={dictionary.hospital.overview.type}
              value={dictionary.hospital.type[hospital.type]}
            />
            <Detail
              label={dictionary.hospital.overview.registrationNumber}
              value={hospital.registrationNumber}
            />
            <Detail label={dictionary.hospital.overview.phone} value={hospital.phone} />
            <Detail
              label={dictionary.hospital.overview.emergencyPhone}
              value={hospital.emergencyPhone}
            />
            <Detail
              label={dictionary.hospital.overview.email}
              value={hospital.email ?? dictionary.common.dash}
            />
            <Detail
              label={dictionary.hospital.overview.queuing}
              value={
                hospital.allowQueuing
                  ? dictionary.hospital.overview.queuingOn
                  : dictionary.hospital.overview.queuingOff
              }
            />
          </div>
          <Detail label={dictionary.hospital.overview.address} value={hospital.address} />
          {hospital.status === 'REJECTED' && hospital.rejectionReason ? (
            <div>
              <p className="text-muted-foreground">
                {dictionary.hospital.overview.rejectionReason}
              </p>
              <p className="mt-1 font-medium">{hospital.rejectionReason}</p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {unitsQuery.isError ? (
        <FormAlert>{dictionary.hospital.errors.loadFailed}</FormAlert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{dictionary.hospital.overview.stats.units}</CardTitle>
          <CardDescription>{dictionary.hospital.units.description}</CardDescription>
        </CardHeader>
        <CardContent>
          {unitsQuery.isLoading ? (
            <PageLoader />
          ) : units.length === 0 ? (
            <p className="text-sm text-muted-foreground">{dictionary.hospital.units.empty}</p>
          ) : (
            <ul className="divide-y">
              {units.map((unit) => (
                <li
                  key={unit.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-medium">{unit.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {dictionary.hospital.unitType[unit.type]} ·{' '}
                      {dictionary.hospital.units.available}: {unit.availableBeds}/
                      {unit.totalBeds}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={localeHref(locale, routes.hospital.unit(unit.id))}>
                      {dictionary.hospital.units.view}
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-medium">{value}</p>
    </div>
  );
}
