'use client';

import Link from 'next/link';
import { useCareUnitDetailQuery } from '@/features/search/api/search.hooks';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { useDictionary, useLocale } from '@/shared/providers/locale-provider';

/**
 * Placeholder for the reservation flow (FR-RS-*). The search detail page links
 * verified users here; the full request form lands in a later task.
 */
export function ReserveUnitView({ unitId }: { unitId: string }) {
  const { locale, dictionary } = useLocale();
  const { data, isLoading, isError, refetch } = useCareUnitDetailQuery(unitId);

  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <CardTitle>{dictionary.search.detail.reserve}</CardTitle>
        <CardDescription>
          {isLoading
            ? dictionary.search.loading
            : data
              ? `${data.name} · ${data.hospital.name}`
              : dictionary.search.error}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isError ? (
          <Button variant="outline" onClick={() => void refetch()}>
            {dictionary.search.retry}
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">{dictionary.common.soon}</p>
        )}
        <Button asChild variant="ghost">
          <Link href={localeHref(locale, routes.search.unit(unitId))}>
            {dictionary.search.detail.back}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
