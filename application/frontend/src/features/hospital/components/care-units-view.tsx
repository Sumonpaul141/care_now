'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { localeHref, routes } from '@/common/constants/routes.constants';
import {
  CARE_UNIT_TYPES,
  type CareUnitDto,
  type CareUnitType,
  type CreateCareUnitPayload,
} from '@/common/types/hospital.types';
import { fieldErrorsFrom, messageOf } from '@/common/utils/form-error';
import { formatMoneyMinor, toMinorUnits } from '@/common/utils/money';
import {
  useCareUnitsQuery,
  useCreateCareUnitMutation,
  useMyHospitalQuery,
} from '@/features/hospital/api/hospital.hooks';
import { UnitStatusBadge } from '@/features/hospital/components/hospital-badges';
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

export function CareUnitsView() {
  const { locale, dictionary } = useLocale();
  const { user } = useSession();
  const hospitalQuery = useMyHospitalQuery();
  const hospital = hospitalQuery.data;
  const unitsQuery = useCareUnitsQuery(hospital?.id);

  if (hospitalQuery.isLoading || !hospital) return <PageLoader />;

  const isAdmin = user?.role === 'HOSPITAL_ADMIN';
  const units = unitsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{dictionary.hospital.units.title}</h1>
        <p className="text-sm text-muted-foreground">
          {dictionary.hospital.units.description}
        </p>
      </div>

      {isAdmin ? <CreateUnitCard hospitalId={hospital.id} /> : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{dictionary.hospital.units.title}</CardTitle>
          <CardDescription>{dictionary.hospital.units.description}</CardDescription>
        </CardHeader>
        <CardContent>
          {unitsQuery.isLoading ? (
            <PageLoader />
          ) : unitsQuery.isError ? (
            <FormAlert>{dictionary.hospital.errors.loadFailed}</FormAlert>
          ) : units.length === 0 ? (
            <p className="text-sm text-muted-foreground">{dictionary.hospital.units.empty}</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {units.map((unit) => (
                <UnitCard key={unit.id} unit={unit} locale={locale} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function UnitCard({ unit, locale }: { unit: CareUnitDto; locale: string }) {
  const dictionary = useDictionary();

  return (
    <div className="rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{unit.name}</p>
          <p className="text-xs text-muted-foreground">
            {dictionary.hospital.unitType[unit.type]}
            {unit.floorBlock ? ` · ${unit.floorBlock}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <UnitStatusBadge status={unit.status} />
          {unit.isStale ? <Badge tone="warning">{dictionary.hospital.units.stale}</Badge> : null}
          {!unit.isActive ? (
            <Badge tone="neutral">{dictionary.hospital.units.inactive}</Badge>
          ) : null}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-muted-foreground">{dictionary.hospital.units.total}</dt>
          <dd className="font-medium">{unit.totalBeds}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">
            {dictionary.hospital.units.available}
          </dt>
          <dd className="font-medium">{unit.availableBeds}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">
            {dictionary.hospital.units.effective}
          </dt>
          <dd className="font-medium">{unit.effectiveAvailableBeds}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{dictionary.hospital.units.holds}</dt>
          <dd className="font-medium">{unit.activeHolds}</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">
          <span className="text-muted-foreground">{dictionary.hospital.units.priceLabel}: </span>
          <span className="font-medium">
            {formatMoneyMinor(unit.pricePerDayMinor, locale)}
          </span>
        </p>
        <Button variant="outline" size="sm" asChild>
          <Link href={localeHref(locale, routes.hospital.unit(unit.id))}>
            {dictionary.hospital.units.view}
          </Link>
        </Button>
      </div>
    </div>
  );
}

function CreateUnitCard({ hospitalId }: { hospitalId: string }) {
  const dictionary = useDictionary();
  const createUnit = useCreateCareUnitMutation(hospitalId);

  const [name, setName] = useState('');
  const [type, setType] = useState<CareUnitType>('ICU');
  const [floorBlock, setFloorBlock] = useState('');
  const [totalBeds, setTotalBeds] = useState('');
  const [availableBeds, setAvailableBeds] = useState('');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);

    const errors: Record<string, string> = {};
    const total = Number(totalBeds);
    const available = Number(availableBeds);
    const priceMinor = toMinorUnits(price);

    if (name.trim().length < 2) errors.name = dictionary.common.required;
    if (!Number.isInteger(total) || total < 1) errors.totalBeds = dictionary.common.required;
    if (!Number.isInteger(available) || available < 0 || available > total) {
      errors.availableBeds = dictionary.common.required;
    }
    if (!Number.isFinite(priceMinor) || priceMinor < 0) {
      errors.price = dictionary.common.required;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    const payload: CreateCareUnitPayload = {
      name: name.trim(),
      type,
      totalBeds: total,
      availableBeds: available,
      pricePerDayMinor: priceMinor,
      ...(floorBlock.trim() ? { floorBlock: floorBlock.trim() } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };

    try {
      await createUnit.mutateAsync(payload);
      toast.success(dictionary.hospital.units.created);
      setName('');
      setType('ICU');
      setFloorBlock('');
      setTotalBeds('');
      setAvailableBeds('');
      setPrice('');
      setNotes('');
    } catch (error) {
      setFieldErrors(fieldErrorsFrom(error));
      setFormError(messageOf(error, dictionary.hospital.errors.generic));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{dictionary.hospital.units.createTitle}</CardTitle>
        <CardDescription>{dictionary.hospital.units.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
          {formError ? <FormAlert>{formError}</FormAlert> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="unitName"
              label={dictionary.hospital.units.name}
              error={fieldErrors.name}
            >
              <Input
                id="unitName"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={Boolean(fieldErrors.name)}
                disabled={createUnit.isPending}
                required
              />
            </FormField>

            <FormField id="unitType" label={dictionary.hospital.units.type}>
              <Select
                id="unitType"
                value={type}
                onChange={(event) => setType(event.target.value as CareUnitType)}
                disabled={createUnit.isPending}
              >
                {CARE_UNIT_TYPES.map((option) => (
                  <option key={option} value={option}>
                    {dictionary.hospital.unitType[option]}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField id="unitFloor" label={dictionary.hospital.units.floorBlock}>
              <Input
                id="unitFloor"
                value={floorBlock}
                onChange={(event) => setFloorBlock(event.target.value)}
                disabled={createUnit.isPending}
              />
            </FormField>

            <FormField
              id="unitPrice"
              label={dictionary.hospital.units.price}
              error={fieldErrors.price}
            >
              <Input
                id="unitPrice"
                type="number"
                min={0}
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                aria-invalid={Boolean(fieldErrors.price)}
                disabled={createUnit.isPending}
                required
              />
            </FormField>

            <FormField
              id="unitTotalBeds"
              label={dictionary.hospital.units.totalBeds}
              error={fieldErrors.totalBeds}
            >
              <Input
                id="unitTotalBeds"
                type="number"
                min={1}
                step={1}
                value={totalBeds}
                onChange={(event) => setTotalBeds(event.target.value)}
                aria-invalid={Boolean(fieldErrors.totalBeds)}
                disabled={createUnit.isPending}
                required
              />
            </FormField>

            <FormField
              id="unitAvailableBeds"
              label={dictionary.hospital.units.availableBeds}
              error={fieldErrors.availableBeds}
            >
              <Input
                id="unitAvailableBeds"
                type="number"
                min={0}
                step={1}
                value={availableBeds}
                onChange={(event) => setAvailableBeds(event.target.value)}
                aria-invalid={Boolean(fieldErrors.availableBeds)}
                disabled={createUnit.isPending}
                required
              />
            </FormField>
          </div>

          <FormField id="unitNotes" label={dictionary.hospital.units.notes}>
            <Textarea
              id="unitNotes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={createUnit.isPending}
            />
          </FormField>

          <div className="flex justify-end">
            <Button type="submit" disabled={createUnit.isPending}>
              {createUnit.isPending
                ? dictionary.hospital.units.creating
                : dictionary.hospital.units.create}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
