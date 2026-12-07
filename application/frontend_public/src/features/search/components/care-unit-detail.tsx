'use client';

import Link from 'next/link';
import { UnitStatusBadge } from '@/features/hospital/components/hospital-badges';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { formatMoneyMinor } from '@/common/utils/money';
import { formatRelativeTime } from '@/common/utils/relative-time';
import type { CareUnitSearchDetailDto } from '@/common/types/search.types';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { useDictionary, useLocale } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';
import { EmergencyNotice } from './emergency-notice';

export function CareUnitDetail({ unit }: { unit: CareUnitSearchDetailDto }) {
  const { locale, dictionary } = useLocale();
  const { user, status } = useSession();
  const t = dictionary.search.detail;
  const updated = formatRelativeTime(unit.lastAvailabilityUpdateAt, locale);

  const reserveHref =
    status === 'authenticated' && user?.phoneVerified
      ? localeHref(locale, `/reserve/${unit.id}`)
      : status === 'authenticated'
        ? localeHref(locale, routes.profile)
        : `${localeHref(locale, routes.login)}?next=${encodeURIComponent(routes.search.unit(unit.id))}`;

  const reserveLabel =
    status === 'authenticated' && user?.phoneVerified
      ? t.reserve
      : status === 'authenticated'
        ? t.verifyToReserve
        : t.reserveGuest;

  return (
    <div className="space-y-6">
      <Link
        href={localeHref(locale, routes.search.root)}
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← {t.back}
      </Link>

      <EmergencyNotice phone={unit.hospital.emergencyPhone} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{unit.name}</h1>
          <p className="text-sm text-muted-foreground">{unit.hospital.name}</p>
        </div>
        <UnitStatusBadge status={unit.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t.unit}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label={t.type}>{dictionary.hospital.unitType[unit.type]}</Row>
            <Row label={t.effectiveBeds}>
              <span className="font-medium text-emerald-700 dark:text-emerald-400">
                {unit.effectiveAvailableBeds}
              </span>
            </Row>
            <Row label={t.totalBeds}>{unit.totalBeds}</Row>
            <Row label={t.activeHolds}>{unit.activeHolds}</Row>
            <Row label={t.price}>
              {formatMoneyMinor(unit.pricePerDayMinor, locale)} {dictionary.search.result.perDay}
            </Row>
            {unit.floorBlock ? <Row label={t.floorBlock}>{unit.floorBlock}</Row> : null}
            {unit.notes ? <Row label={t.notes}>{unit.notes}</Row> : null}
            <Row label={t.lastUpdated}>
              {updated ? updated : unit.lastAvailabilityUpdateAt}
            </Row>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t.hospital}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label={dictionary.hospital.overview.address}>{unit.hospital.address}</Row>
            <Row label={t.location}>
              {[unit.hospital.city, unit.hospital.district, unit.hospital.division]
                .filter(Boolean)
                .join(', ')}
            </Row>
            <Row label={dictionary.hospital.overview.phone}>{unit.hospital.phone}</Row>
            {unit.hospital.email ? (
              <Row label={dictionary.profile.email}>{unit.hospital.email}</Row>
            ) : null}
            <div className="pt-2">
              <Button asChild variant="outline" size="sm">
                <a href={`tel:${unit.hospital.phone.replace(/\s+/g, '')}`}>
                  {dictionary.search.result.callHospital}
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t.facilities}</CardTitle>
        </CardHeader>
        <CardContent>
          {unit.facilities.length ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {unit.facilities.map((facility) => (
                <li key={facility.id} className="flex items-center justify-between text-sm">
                  <span>{facility.name}</span>
                  {facility.quantity != null ? (
                    <span className="text-muted-foreground">×{facility.quantity}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t.noFacilities}</p>
          )}
        </CardContent>
      </Card>

      <Button asChild size="lg" className="w-full sm:w-auto">
        <Link href={reserveHref}>{reserveLabel}</Link>
      </Button>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}
