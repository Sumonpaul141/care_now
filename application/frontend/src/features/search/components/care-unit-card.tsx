'use client';

import Link from 'next/link';
import { UnitStatusBadge } from '@/features/hospital/components/hospital-badges';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { formatMoneyMinor } from '@/common/utils/money';
import { formatRelativeTime } from '@/common/utils/relative-time';
import type { CareUnitSearchItemDto } from '@/common/types/search.types';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { useDictionary, useLocale } from '@/shared/providers/locale-provider';

export function CareUnitCard({ unit }: { unit: CareUnitSearchItemDto }) {
  const { locale, dictionary } = useLocale();
  const updated = formatRelativeTime(unit.lastAvailabilityUpdateAt, locale);

  return (
    <Card className="h-full">
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={localeHref(locale, routes.search.unit(unit.id))}
              className="font-semibold hover:text-primary"
            >
              {unit.name}
            </Link>
            <p className="text-sm text-muted-foreground">{unit.hospital.name}</p>
          </div>
          <UnitStatusBadge status={unit.status} />
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <span>
            <span className="font-medium text-emerald-700 dark:text-emerald-400">
              {unit.effectiveAvailableBeds}
            </span>
            <span className="text-muted-foreground">
              {' '}
              {dictionary.search.result.beds
                .replace('{available}', String(unit.effectiveAvailableBeds))
                .replace('{total}', String(unit.totalBeds))}
            </span>
          </span>
          <span className="text-muted-foreground">
            {formatMoneyMinor(unit.pricePerDayMinor, locale)} {dictionary.search.result.perDay}
          </span>
          {unit.distanceKm != null ? (
            <span className="text-muted-foreground">
              {dictionary.search.result.distance.replace('{distance}', unit.distanceKm.toFixed(1))}
            </span>
          ) : null}
        </div>

        {unit.isStale ? (
          <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
            {dictionary.search.result.stale}
          </p>
        ) : null}

        {unit.facilities.length ? (
          <div className="flex flex-wrap gap-1.5">
            {unit.facilities.slice(0, 4).map((facility) => (
              <span
                key={facility.id}
                className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
              >
                {facility.name}
              </span>
            ))}
            {unit.facilities.length > 4 ? (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                +{unit.facilities.length - 4}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-xs text-muted-foreground">
            {updated
              ? dictionary.search.result.updated.replace('{time}', updated)
              : unit.lastAvailabilityUpdateAt}
          </span>
          <div className="flex gap-2">
            <Button asChild size="sm" variant="outline">
              <a href={`tel:${unit.hospital.phone.replace(/\s+/g, '')}`}>
                {dictionary.search.result.callHospital}
              </a>
            </Button>
            <Button asChild size="sm">
              <Link href={localeHref(locale, routes.search.unit(unit.id))}>
                {dictionary.search.result.viewDetails}
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
