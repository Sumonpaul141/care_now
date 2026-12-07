'use client';

'use client';

import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { localeHref, routes } from '@/common/constants/routes.constants';
import {
  CARE_UNIT_TYPES,
  type CareUnitDto,
  type CareUnitFacilityDto,
  type CareUnitType,
  type UpdateCareUnitPayload,
} from '@/common/types/hospital.types';
import { fieldErrorsFrom, messageOf } from '@/common/utils/form-error';
import { formatMoneyMinor, toMajorUnits, toMinorUnits } from '@/common/utils/money';
import {
  useAvailabilityLogsQuery,
  useCareUnitQuery,
  useFacilitiesQuery,
  useMyHospitalQuery,
  useSetCareUnitActiveMutation,
  useSetCareUnitFacilitiesMutation,
  useUpdateAvailabilityMutation,
  useUpdateCareUnitMutation,
} from '@/features/hospital/api/hospital.hooks';
import {
  UnitStatusBadge,
} from '@/features/hospital/components/hospital-badges';
import { FormAlert } from '@/shared/components/feedback/form-alert';
import { PageLoader } from '@/shared/components/feedback/page-loader';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { FormField } from '@/shared/components/ui/form-field';
import { Input } from '@/shared/components/ui/input';
import { Select } from '@/shared/components/ui/select';
import { Textarea } from '@/shared/components/ui/textarea';
import { useDictionary, useLocale } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';

export function CareUnitDetailView({ unitId }: { unitId: string }) {
  const hospitalQuery = useMyHospitalQuery();
  const hospitalId = hospitalQuery.data?.id;
  const unitQuery = useCareUnitQuery(hospitalId, unitId);

  if (hospitalQuery.isLoading || !hospitalId) return <PageLoader />;

  if (unitQuery.isLoading) return <PageLoader />;
  if (unitQuery.isError || !unitQuery.data) {
    return <UnitLoadError />;
  }

  return (
    <UnitDetail
      hospitalId={hospitalId}
      unit={unitQuery.data}
      canManage={hospitalQuery.data?.status !== 'REJECTED' && hospitalQuery.data?.status !== 'SUSPENDED'}
    />
  );
}

function UnitLoadError() {
  const dictionary = useDictionary();
  const { locale } = useLocale();
  return (
    <div className="space-y-4">
      <FormAlert>{dictionary.hospital.errors.loadFailed}</FormAlert>
      <Button variant="outline" asChild>
        <Link href={localeHref(locale, routes.hospital.units)}>
          {dictionary.hospital.unit.back}
        </Link>
      </Button>
    </div>
  );
}

function UnitDetail({
  hospitalId,
  unit,
  canManage,
}: {
  hospitalId: string;
  unit: CareUnitDto;
  canManage: boolean;
}) {
  const { locale, dictionary } = useLocale();
  const { user } = useSession();
  const isAdmin = user?.role === 'HOSPITAL_ADMIN';

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2 mb-2">
          <Link href={localeHref(locale, routes.hospital.units)}>
            ← {dictionary.hospital.unit.back}
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{unit.name}</h1>
              <UnitStatusBadge status={unit.status} />
              {unit.isStale ? (
                <Badge tone="warning">{dictionary.hospital.units.stale}</Badge>
              ) : null}
              {!unit.isActive ? (
                <Badge tone="neutral">{dictionary.hospital.units.inactive}</Badge>
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground">
              {dictionary.hospital.unitType[unit.type]}
              {unit.floorBlock ? ` · ${unit.floorBlock}` : ''} ·{' '}
              {formatMoneyMinor(unit.pricePerDayMinor, locale)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label={dictionary.hospital.units.total} value={unit.totalBeds} />
        <Metric label={dictionary.hospital.units.available} value={unit.availableBeds} />
        <Metric label={dictionary.hospital.units.effective} value={unit.effectiveAvailableBeds} />
        <Metric label={dictionary.hospital.units.holds} value={unit.activeHolds} />
      </div>

      {unit.notes ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{dictionary.hospital.units.notes}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-line text-sm text-muted-foreground">{unit.notes}</p>
          </CardContent>
        </Card>
      ) : null}

      <AvailabilityCard
        hospitalId={hospitalId}
        unit={unit}
        canManage={canManage}
      />

      <FacilitiesCard
        key={`${unit.id}-${unit.type}`}
        hospitalId={hospitalId}
        unit={unit}
        canEdit={isAdmin && canManage}
      />

      {isAdmin ? (
        <UnitEditCard hospitalId={hospitalId} unit={unit} canManage={canManage} />
      ) : null}

      <HistoryCard unitId={unit.id} />

      {isAdmin ? (
        <UnitActiveCard hospitalId={hospitalId} unit={unit} canManage={canManage} />
      ) : null}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border bg-background p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function AvailabilityCard({
  hospitalId,
  unit,
  canManage,
}: {
  hospitalId: string;
  unit: CareUnitDto;
  canManage: boolean;
}) {
  const dictionary = useDictionary();
  const updateAvailability = useUpdateAvailabilityMutation(hospitalId, unit.id);

  const [availableBeds, setAvailableBeds] = useState(String(unit.availableBeds));
  const [note, setNote] = useState('');
  const [closed, setClosed] = useState(unit.status === 'CLOSED');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    if (!closed) {
      const value = Number(availableBeds);
      if (!Number.isInteger(value) || value < 0 || value > unit.totalBeds) {
        setError(dictionary.common.required);
        return;
      }
    }

    try {
      const result = await updateAvailability.mutateAsync({
        ...(closed ? { status: 'CLOSED' as const } : { availableBeds: Number(availableBeds) }),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      setAvailableBeds(String(result.careUnit.availableBeds));
      setClosed(result.careUnit.status === 'CLOSED');
      setNote('');
      toast.success(dictionary.hospital.unit.updated);
    } catch (err) {
      setError(messageOf(err, dictionary.hospital.errors.generic));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          {dictionary.hospital.unit.availabilityTitle}
        </CardTitle>
        <CardDescription>
          {dictionary.hospital.unit.availabilityDescription}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-3">
          {error ? <FormAlert>{error}</FormAlert> : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              id="availabilityBeds"
              label={dictionary.hospital.unit.availableBeds}
              hint={`0 – ${unit.totalBeds}`}
            >
              <Input
                id="availabilityBeds"
                type="number"
                min={0}
                max={unit.totalBeds}
                step={1}
                value={availableBeds}
                onChange={(event) => setAvailableBeds(event.target.value)}
                disabled={updateAvailability.isPending || closed || !canManage}
                required={!closed}
              />
            </FormField>

            <FormField id="availabilityNote" label={dictionary.hospital.unit.note}>
              <Input
                id="availabilityNote"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                disabled={updateAvailability.isPending || !canManage}
              />
            </FormField>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={closed}
              onChange={(event) => setClosed(event.target.checked)}
              disabled={updateAvailability.isPending || !canManage}
              className="size-4 rounded border-input"
            />
            {dictionary.hospital.unit.closed}
          </label>

          {canManage ? (
            <div className="flex justify-end">
              <Button type="submit" disabled={updateAvailability.isPending}>
                {updateAvailability.isPending
                  ? dictionary.hospital.unit.updating
                  : dictionary.hospital.unit.update}
              </Button>
            </div>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}

function FacilitiesCard({
  hospitalId,
  unit,
  canEdit,
}: {
  hospitalId: string;
  unit: CareUnitDto;
  canEdit: boolean;
}) {
  const dictionary = useDictionary();
  const facilitiesQuery = useFacilitiesQuery(unit.type, '');
  const setFacilities = useSetCareUnitFacilitiesMutation(hospitalId, unit.id);

  const initial = useMemo(() => {
    const map: Record<string, string> = {};
    for (const facility of unit.facilities) {
      map[facility.facilityId] = facility.quantity?.toString() ?? '';
    }
    return map;
  }, [unit.facilities]);

  const [selection, setSelection] = useState<Record<string, string>>(initial);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const selectedCount = Object.keys(selection).length;
  const visible = (facilitiesQuery.data?.items ?? []).filter((facility) => {
    if (!search.trim()) return true;
    const needle = search.trim().toLowerCase();
    return (
      facility.name.toLowerCase().includes(needle) ||
      facility.code.toLowerCase().includes(needle) ||
      facility.category.toLowerCase().includes(needle)
    );
  });

  function toggle(facilityId: string): void {
    setSelection((current) => {
      const next = { ...current };
      if (facilityId in next) delete next[facilityId];
      else next[facilityId] = '';
      return next;
    });
  }

  function setQuantity(facilityId: string, value: string): void {
    setSelection((current) => ({ ...current, [facilityId]: value }));
  }

  async function handleSave(): Promise<void> {
    setError(null);

    try {
      const list = Object.entries(selection).map(([facilityId, quantity]) => {
        const trimmed = quantity.trim();
        if (!trimmed) return { facilityId };
        const parsed = Number(trimmed);
        if (!Number.isInteger(parsed) || parsed < 0) {
          throw new Error('invalid');
        }
        return { facilityId, quantity: parsed };
      });

      await setFacilities.mutateAsync(list);
      toast.success(dictionary.hospital.unit.facilitiesSaved);
    } catch (err) {
      if (err instanceof Error && err.message === 'invalid') {
        setError(dictionary.common.required);
        return;
      }
      setError(messageOf(err, dictionary.hospital.errors.generic));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{dictionary.hospital.unit.facilitiesTitle}</CardTitle>
        <CardDescription>
          {dictionary.hospital.unit.facilitiesDescription}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {error ? <FormAlert>{error}</FormAlert> : null}

        {!canEdit ? (
          <FacilitySummary facilities={unit.facilities} />
        ) : (
          <>
            <Input
              placeholder={dictionary.hospital.unit.facilitySearch}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              disabled={setFacilities.isPending}
            />

            {facilitiesQuery.isLoading ? (
              <PageLoader />
            ) : facilitiesQuery.isError ? (
              <FormAlert>{dictionary.hospital.errors.loadFailed}</FormAlert>
            ) : visible.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {dictionary.hospital.unit.facilityEmpty}
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {visible.map((facility) => {
                  const checked = facility.id in selection;
                  return (
                    <div
                      key={facility.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2"
                    >
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(facility.id)}
                          disabled={setFacilities.isPending}
                          className="size-4 rounded border-input"
                        />
                        <span>
                          {facility.name}{' '}
                          <span className="text-xs text-muted-foreground">
                            ({facility.category})
                          </span>
                        </span>
                      </label>
                      {checked ? (
                        <Input
                          aria-label={dictionary.hospital.unit.quantity}
                          placeholder={dictionary.hospital.unit.quantity}
                          type="number"
                          min={0}
                          step={1}
                          value={selection[facility.id] ?? ''}
                          onChange={(event) => setQuantity(facility.id, event.target.value)}
                          disabled={setFacilities.isPending}
                          className="h-8 w-24"
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {dictionary.hospital.unit.facilitiesTitle}: {selectedCount}
              </p>
              <Button
                type="button"
                onClick={() => void handleSave()}
                disabled={setFacilities.isPending}
              >
                {setFacilities.isPending
                  ? dictionary.hospital.unit.facilitiesSaving
                  : dictionary.hospital.unit.facilitiesSave}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function FacilitySummary({ facilities }: { facilities: CareUnitFacilityDto[] }) {
  const dictionary = useDictionary();
  if (facilities.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">{dictionary.hospital.unit.facilityEmpty}</p>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {facilities.map((facility) => (
        <Badge key={facility.facilityId} tone="info">
          {facility.name}
          {facility.quantity ? ` × ${facility.quantity}` : ''}
        </Badge>
      ))}
    </div>
  );
}

function UnitEditCard({
  hospitalId,
  unit,
  canManage,
}: {
  hospitalId: string;
  unit: CareUnitDto;
  canManage: boolean;
}) {
  const dictionary = useDictionary();
  const updateUnit = useUpdateCareUnitMutation(hospitalId, unit.id);

  const [name, setName] = useState(unit.name);
  const [type, setType] = useState<CareUnitType>(unit.type);
  const [floorBlock, setFloorBlock] = useState(unit.floorBlock ?? '');
  const [totalBeds, setTotalBeds] = useState(String(unit.totalBeds));
  const [price, setPrice] = useState(toMajorUnits(unit.pricePerDayMinor));
  const [notes, setNotes] = useState(unit.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    const errors: Record<string, string> = {};
    const total = Number(totalBeds);
    const priceMinor = toMinorUnits(price);
    if (name.trim().length < 2) errors.name = dictionary.common.required;
    if (!Number.isInteger(total) || total < 1) errors.totalBeds = dictionary.common.required;
    if (!Number.isFinite(priceMinor) || priceMinor < 0) {
      errors.price = dictionary.common.required;
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    const payload: UpdateCareUnitPayload = {
      name: name.trim(),
      type,
      totalBeds: total,
      pricePerDayMinor: priceMinor,
      floorBlock: floorBlock.trim() ? floorBlock.trim() : null,
      notes: notes.trim() ? notes.trim() : null,
    };

    try {
      await updateUnit.mutateAsync(payload);
      toast.success(dictionary.hospital.unit.saved);
    } catch (err) {
      setFieldErrors(fieldErrorsFrom(err));
      setError(messageOf(err, dictionary.hospital.errors.generic));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{dictionary.hospital.unit.editTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
          {error ? <FormAlert>{error}</FormAlert> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="editUnitName"
              label={dictionary.hospital.units.name}
              error={fieldErrors.name}
            >
              <Input
                id="editUnitName"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={Boolean(fieldErrors.name)}
                disabled={updateUnit.isPending || !canManage}
                required
              />
            </FormField>

            <FormField id="editUnitType" label={dictionary.hospital.units.type}>
              <Select
                id="editUnitType"
                value={type}
                onChange={(event) => setType(event.target.value as CareUnitType)}
                disabled={updateUnit.isPending || !canManage}
              >
                {CARE_UNIT_TYPES.map((option) => (
                  <option key={option} value={option}>
                    {dictionary.hospital.unitType[option]}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField id="editUnitFloor" label={dictionary.hospital.units.floorBlock}>
              <Input
                id="editUnitFloor"
                value={floorBlock}
                onChange={(event) => setFloorBlock(event.target.value)}
                disabled={updateUnit.isPending || !canManage}
              />
            </FormField>

            <FormField
              id="editUnitTotalBeds"
              label={dictionary.hospital.units.totalBeds}
              error={fieldErrors.totalBeds}
            >
              <Input
                id="editUnitTotalBeds"
                type="number"
                min={1}
                step={1}
                value={totalBeds}
                onChange={(event) => setTotalBeds(event.target.value)}
                aria-invalid={Boolean(fieldErrors.totalBeds)}
                disabled={updateUnit.isPending || !canManage}
                required
              />
            </FormField>

            <FormField
              id="editUnitPrice"
              label={dictionary.hospital.units.price}
              error={fieldErrors.price}
            >
              <Input
                id="editUnitPrice"
                type="number"
                min={0}
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                aria-invalid={Boolean(fieldErrors.price)}
                disabled={updateUnit.isPending || !canManage}
                required
              />
            </FormField>
          </div>

          <FormField id="editUnitNotes" label={dictionary.hospital.units.notes}>
            <Textarea
              id="editUnitNotes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={updateUnit.isPending || !canManage}
            />
          </FormField>

          <div className="flex justify-end">
            <Button type="submit" disabled={updateUnit.isPending || !canManage}>
              {updateUnit.isPending
                ? dictionary.hospital.unit.saving
                : dictionary.hospital.unit.save}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function UnitActiveCard({
  hospitalId,
  unit,
  canManage,
}: {
  hospitalId: string;
  unit: CareUnitDto;
  canManage: boolean;
}) {
  const dictionary = useDictionary();
  const setActive = useSetCareUnitActiveMutation(hospitalId, unit.id);
  const [error, setError] = useState<string | null>(null);

  async function toggle(): Promise<void> {
    setError(null);
    try {
      await setActive.mutateAsync(!unit.isActive);
      toast.success(
        unit.isActive
          ? dictionary.hospital.unit.deactivated
          : dictionary.hospital.unit.reactivated,
      );
    } catch (err) {
      setError(messageOf(err, dictionary.hospital.errors.generic));
    }
  }

  return (
    <Card>
      <CardContent className="space-y-3 py-6">
        {error ? <FormAlert>{error}</FormAlert> : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {unit.isActive
              ? dictionary.hospital.unit.deactivate
              : dictionary.hospital.unit.reactivate}
          </p>
          <Button
            variant={unit.isActive ? 'destructive' : 'default'}
            onClick={() => void toggle()}
            disabled={setActive.isPending || !canManage}
          >
            {unit.isActive
              ? dictionary.hospital.unit.deactivate
              : dictionary.hospital.unit.reactivate}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function HistoryCard({ unitId }: { unitId: string }) {
  const { locale, dictionary } = useLocale();
  const [page, setPage] = useState(1);
  const limit = 10;
  const logsQuery = useAvailabilityLogsQuery(unitId, page, limit);
  const logs = logsQuery.data?.items ?? [];
  const totalItems = logsQuery.data?.totalItems ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{dictionary.hospital.unit.historyTitle}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {logsQuery.isLoading ? (
          <PageLoader />
        ) : logsQuery.isError ? (
          <FormAlert>{dictionary.hospital.errors.loadFailed}</FormAlert>
        ) : logs.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {dictionary.hospital.unit.historyEmpty}
          </p>
        ) : (
          <ul className="divide-y">
            {logs.map((log) => (
              <li key={log.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div>
                  <p className="text-sm font-medium">
                    {dictionary.hospital.unit.oldToNew
                      .replace('{old}', String(log.oldAvailableBeds))
                      .replace('{new}', String(log.newAvailableBeds))}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {log.changedByName
                      ? dictionary.hospital.unit.changedBy.replace('{name}', log.changedByName)
                      : dictionary.hospital.unit.system}
                    {log.note ? ` · ${log.note}` : ''}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  {new Date(log.createdAt).toLocaleString(locale, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </li>
            ))}
          </ul>
        )}

        {totalPages > 1 ? (
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || logsQuery.isFetching}
            >
              {dictionary.common.previous}
            </Button>
            <span className="text-xs text-muted-foreground">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page >= totalPages || logsQuery.isFetching}
            >
              {dictionary.common.next}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
