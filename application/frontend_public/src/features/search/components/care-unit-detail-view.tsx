'use client';

import { CareUnitDetail } from '@/features/search/components/care-unit-detail';
import { useCareUnitDetailQuery } from '@/features/search/api/search.hooks';
import { Button } from '@/shared/components/ui/button';
import { useDictionary } from '@/shared/providers/locale-provider';

export function CareUnitDetailView({ unitId }: { unitId: string }) {
  const dictionary = useDictionary();
  const { data, isLoading, isError, refetch } = useCareUnitDetailQuery(unitId);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">{dictionary.search.loading}</p>;
  }
  if (isError || !data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">{dictionary.search.error}</p>
        <Button variant="outline" onClick={() => void refetch()}>
          {dictionary.search.retry}
        </Button>
      </div>
    );
  }
  return <CareUnitDetail unit={data} />;
}
