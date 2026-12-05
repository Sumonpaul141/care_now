'use client';

import { useState } from 'react';
import { CareUnitCard } from '@/features/search/components/care-unit-card';
import { SearchFilters } from '@/features/search/components/search-filters';
import { useSearchCareUnitsQuery } from '@/features/search/api/search.hooks';
import type { SearchQuery } from '@/common/types/search.types';
import { Button } from '@/shared/components/ui/button';
import { useDictionary } from '@/shared/providers/locale-provider';

const INITIAL: SearchQuery = { page: 1, limit: 20, sort: 'distance', facilityMode: 'all' };

export default function SearchPage() {
  const dictionary = useDictionary();
  const t = dictionary.search;
  const [query, setQuery] = useState<SearchQuery>(INITIAL);

  const { data, isLoading, isError, refetch } = useSearchCareUnitsQuery(query);
  const meta = data?.meta;
  const items = data?.items ?? [];

  function goToPage(next: number): void {
    setQuery((prev) => ({ ...prev, page: next }));
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t.title}</h1>
        <p className="text-sm text-muted-foreground">{t.description}</p>
      </div>

      <SearchFilters value={query} onChange={setQuery} />

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {meta ? `${meta.totalItems} ${t.results}` : ''}
        </span>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t.loading}</p>
      ) : isError ? (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">{t.error}</p>
          <Button variant="outline" onClick={() => void refetch()}>
            {t.retry}
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.noResults}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((unit) => (
            <CareUnitCard key={unit.id} unit={unit} />
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!meta.hasPrev}
            onClick={() => goToPage(query.page ? query.page - 1 : 1)}
          >
            ←
          </Button>
          <span className="text-sm text-muted-foreground">
            {query.page} / {meta.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!meta.hasNext}
            onClick={() => goToPage((query.page ?? 1) + 1)}
          >
            →
          </Button>
        </div>
      ) : null}
    </div>
  );
}
