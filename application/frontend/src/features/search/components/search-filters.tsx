'use client';

import { useState } from 'react';
import { useFacilitiesQuery } from '@/features/search/api/search.hooks';
import { CARE_UNIT_TYPES, HOSPITAL_TYPES } from '@/common/types/hospital.types';
import type { SearchQuery } from '@/common/types/search.types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Select } from '@/shared/components/ui/select';
import { useDictionary } from '@/shared/providers/locale-provider';

interface SearchFiltersProps {
  value: SearchQuery;
  onChange: (query: SearchQuery) => void;
}

const EMPTY: SearchQuery = {
  page: 1,
  limit: 20,
  sort: 'distance',
  facilityMode: 'all',
};

export function SearchFilters({ value, onChange }: SearchFiltersProps) {
  const dictionary = useDictionary();
  const t = dictionary.search.filters;
  const facilitiesQuery = useFacilitiesQuery();

  const [draft, setDraft] = useState<SearchQuery>({ ...EMPTY, ...value });
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(false);

  function patch(p: Partial<SearchQuery>): void {
    setDraft((prev) => ({ ...prev, ...p }));
  }

  function toggleFacility(id: string): void {
    setDraft((prev) => {
      const set = new Set(prev.facilities ?? []);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return { ...prev, facilities: Array.from(set) };
    });
  }

  function useMyLocation(): void {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    setLocating(true);
    setGeoError(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        patch({ lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)) });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setGeoError(true);
      },
      { enableHighAccuracy: false, timeout: 10_000 },
    );
  }

  function apply(): void {
    const next: SearchQuery = { ...draft, page: 1 };
    if (!next.lat || !next.lng) {
      delete next.radiusKm;
    }
    onChange(next);
  }

  function reset(): void {
    const cleared = { ...EMPTY };
    setDraft(cleared);
    onChange(cleared);
  }

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">{t.title}</h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label={t.keyword}>
          <Input
            value={draft.search ?? ''}
            onChange={(e) => patch({ search: e.target.value })}
            placeholder={t.keyword}
          />
        </Field>

        <Field label={t.unitType}>
          <Select
            value={draft.unitType ?? ''}
            onChange={(e) => patch({ unitType: (e.target.value || undefined) as SearchQuery['unitType'] })}
          >
            <option value="">{t.allUnitTypes}</option>
            {CARE_UNIT_TYPES.map((type) => (
              <option key={type} value={type}>
                {dictionary.hospital.unitType[type]}
              </option>
            ))}
          </Select>
        </Field>

        <Field label={t.hospitalType}>
          <Select
            value={draft.hospitalType ?? ''}
            onChange={(e) => patch({ hospitalType: (e.target.value || undefined) as SearchQuery['hospitalType'] })}
          >
            <option value="">{t.allHospitalTypes}</option>
            {HOSPITAL_TYPES.map((type) => (
              <option key={type} value={type}>
                {dictionary.hospital.type[type]}
              </option>
            ))}
          </Select>
        </Field>

        <Field label={t.city}>
          <Input value={draft.city ?? ''} onChange={(e) => patch({ city: e.target.value })} />
        </Field>

        <Field label={t.district}>
          <Input value={draft.district ?? ''} onChange={(e) => patch({ district: e.target.value })} />
        </Field>

        <Field label={t.availability}>
          <Select
            value={draft.availability ?? ''}
            onChange={(e) => patch({ availability: (e.target.value || undefined) as SearchQuery['availability'] })}
          >
            <option value="">{t.anyAvailability}</option>
            {(['AVAILABLE', 'LIMITED', 'FULL'] as const).map((status) => (
              <option key={status} value={status}>
                {dictionary.hospital.unitStatus[status]}
              </option>
            ))}
          </Select>
        </Field>

        <Field label={t.priceMin}>
          <Input
            type="number"
            min={0}
            value={draft.priceMinMinor ?? ''}
            onChange={(e) =>
              patch({ priceMinMinor: e.target.value ? Number(e.target.value) * 100 : undefined })
            }
          />
        </Field>

        <Field label={t.priceMax}>
          <Input
            type="number"
            min={0}
            value={draft.priceMaxMinor ?? ''}
            onChange={(e) =>
              patch({ priceMaxMinor: e.target.value ? Number(e.target.value) * 100 : undefined })
            }
          />
        </Field>

        <Field label={t.sort}>
          <Select
            value={draft.sort ?? 'distance'}
            onChange={(e) => patch({ sort: e.target.value as SearchQuery['sort'] })}
          >
            <option value="distance">{t.sortDistance}</option>
            <option value="availability">{t.sortAvailability}</option>
            <option value="updated">{t.sortUpdated}</option>
          </Select>
        </Field>
      </div>

      <div className="rounded-md border border-dashed p-3">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={useMyLocation} disabled={locating}>
            {locating ? dictionary.common.loading : t.useLocation}
          </Button>
          {draft.lat && draft.lng ? (
            <>
              <span className="text-xs text-emerald-700 dark:text-emerald-400">{t.locationSet}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => patch({ lat: undefined, lng: undefined, radiusKm: undefined })}
              >
                {t.clearLocation}
              </Button>
            </>
          ) : null}
          {geoError ? <span className="text-xs text-destructive">⚠</span> : null}
        </div>
        {draft.lat && draft.lng ? (
          <Field label={t.radiusKm}>
            <Input
              type="number"
              min={1}
              max={1000}
              value={draft.radiusKm ?? ''}
              onChange={(e) => patch({ radiusKm: e.target.value ? Number(e.target.value) : undefined })}
            />
          </Field>
        ) : null}
      </div>

      <div>
        <Label className="mb-1 block">{t.facilities}</Label>
        <div className="flex flex-wrap gap-1.5">
          {facilitiesQuery.isLoading ? (
            <span className="text-sm text-muted-foreground">{dictionary.common.loading}</span>
          ) : (
            facilitiesQuery.data?.map((facility) => {
              const selected = (draft.facilities ?? []).includes(facility.id);
              return (
                <button
                  key={facility.id}
                  type="button"
                  onClick={() => toggleFacility(facility.id)}
                  className={
                    selected
                      ? 'rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground'
                      : 'rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted/70'
                  }
                >
                  {facility.name}
                </button>
              );
            })
          )}
        </div>
        {draft.facilities?.length ? (
          <div className="mt-2">
            <Label className="text-xs">{t.facilityMode}</Label>
            <Select
              value={draft.facilityMode ?? 'all'}
              onChange={(e) => patch({ facilityMode: e.target.value as 'all' | 'any' })}
              className="mt-1 max-w-xs"
            >
              <option value="all">{t.facilityModeAll}</option>
              <option value="any">{t.facilityModeAny}</option>
            </Select>
          </div>
        ) : null}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={draft.includeFull ?? false}
          onChange={(e) => patch({ includeFull: e.target.checked })}
        />
        {t.includeFull}
      </label>

      <div className="flex gap-2">
        <Button type="button" onClick={apply}>
          {t.apply}
        </Button>
        <Button type="button" variant="ghost" onClick={reset}>
          {t.reset}
        </Button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
