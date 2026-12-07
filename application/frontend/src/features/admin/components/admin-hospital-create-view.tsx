'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { localeHref, routes } from '@/common/constants/routes.constants';
import type {
  AdminHospitalCareUnitInput,
  CreateAdminHospitalPayload,
  CreatedAdminHospitalDto,
} from '@/common/types/admin.types';
import {
  CARE_UNIT_TYPES,
  HOSPITAL_TYPES,
  type CareUnitType,
  type HospitalType,
} from '@/common/types/hospital.types';
import { fieldErrorsFrom, messageOf } from '@/common/utils/form-error';
import { toMinorUnits } from '@/common/utils/money';
import { isEmail, isValidBdPhone, normalizeBdPhone } from '@/common/utils/phone';
import { useCreateAdminHospitalMutation } from '@/features/admin/api/admin.hooks';
import { FormAlert } from '@/shared/components/feedback/form-alert';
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

interface UnitDraft {
  key: string;
  name: string;
  type: CareUnitType;
  floorBlock: string;
  totalBeds: string;
  availableBeds: string;
  price: string;
  notes: string;
}

function newUnitDraft(): UnitDraft {
  return {
    key: crypto.randomUUID(),
    name: '',
    type: 'ICU',
    floorBlock: '',
    totalBeds: '',
    availableBeds: '',
    price: '',
    notes: '',
  };
}

function toUnitInput(unit: UnitDraft): AdminHospitalCareUnitInput {
  return {
    name: unit.name.trim(),
    type: unit.type,
    totalBeds: Number(unit.totalBeds),
    availableBeds: Number(unit.availableBeds),
    pricePerDayMinor: toMinorUnits(unit.price),
    ...(unit.floorBlock.trim() ? { floorBlock: unit.floorBlock.trim() } : {}),
    ...(unit.notes.trim() ? { notes: unit.notes.trim() } : {}),
  };
}

export function AdminHospitalCreateView() {
  const { locale, dictionary } = useLocale();
  const dict = dictionary.admin.hospitals.createPage;
  const onboarding = dictionary.hospital.onboarding;
  const unitsDict = dictionary.hospital.units;
  const staffDict = dictionary.hospital.staff;
  const required = dictionary.common.required;

  const createHospital = useCreateAdminHospitalMutation();

  const [name, setName] = useState('');
  const [type, setType] = useState<HospitalType>('PRIVATE');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [division, setDivision] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [phone, setPhone] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [email, setEmail] = useState('');
  const [documents, setDocuments] = useState('');
  const [allowQueuing, setAllowQueuing] = useState(true);

  const [adminFullName, setAdminFullName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminLocale, setAdminLocale] = useState<'en' | 'bn'>('en');

  const [units, setUnits] = useState<UnitDraft[]>([]);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedAdminHospitalDto | null>(null);

  function updateUnit(key: string, patch: Partial<UnitDraft>): void {
    setUnits((current) =>
      current.map((unit) => (unit.key === key ? { ...unit, ...patch } : unit)),
    );
  }

  function removeUnit(key: string): void {
    setUnits((current) => current.filter((unit) => unit.key !== key));
  }

  function validate(): Record<string, string> {
    const errors: Record<string, string> = {};

    if (name.trim().length < 2) errors.name = required;
    if (registrationNumber.trim().length < 2) errors.registrationNumber = required;
    if (address.trim().length < 5) errors.address = required;
    if (city.trim().length < 2) errors.city = required;
    if (district.trim().length < 2) errors.district = required;
    if (division.trim().length < 2) errors.division = required;
    if (!isValidBdPhone(phone)) errors.phone = required;
    if (!isValidBdPhone(emergencyPhone)) errors.emergencyPhone = required;
    if (email.trim() && !isEmail(email)) errors.email = required;

    if (latitude.trim()) {
      const value = Number(latitude);
      if (!Number.isFinite(value) || value < -90 || value > 90) {
        errors.latitude = required;
      }
    }
    if (longitude.trim()) {
      const value = Number(longitude);
      if (!Number.isFinite(value) || value < -180 || value > 180) {
        errors.longitude = required;
      }
    }

    if (adminFullName.trim().length < 2) errors['admin.fullName'] = required;
    if (!isValidBdPhone(adminPhone)) errors['admin.phone'] = required;
    if (adminEmail.trim() && !isEmail(adminEmail)) errors['admin.email'] = required;

    const names = new Map<string, number>();
    units.forEach((unit, index) => {
      const total = Number(unit.totalBeds);
      const available = Number(unit.availableBeds);
      const priceMinor = toMinorUnits(unit.price);

      if (unit.name.trim().length < 2) {
        errors[`careUnits.${index}.name`] = required;
      }
      if (!Number.isInteger(total) || total < 1) {
        errors[`careUnits.${index}.totalBeds`] = required;
      }
      if (!Number.isInteger(available) || available < 0 || available > total) {
        errors[`careUnits.${index}.availableBeds`] = required;
      }
      if (!Number.isFinite(priceMinor) || priceMinor < 0) {
        errors[`careUnits.${index}.pricePerDayMinor`] = required;
      }

      const keyName = unit.name.trim().toLowerCase();
      if (keyName) {
        if (names.has(keyName)) {
          errors[`careUnits.${index}.name`] = dict.duplicateUnit;
        } else {
          names.set(keyName, index);
        }
      }
    });

    return errors;
  }

  function buildPayload(): CreateAdminHospitalPayload {
    const documentList = documents
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 10);

    return {
      name: name.trim(),
      type,
      registrationNumber: registrationNumber.trim(),
      address: address.trim(),
      city: city.trim(),
      district: district.trim(),
      division: division.trim(),
      ...(latitude.trim() ? { latitude: Number(latitude) } : {}),
      ...(longitude.trim() ? { longitude: Number(longitude) } : {}),
      phone: normalizeBdPhone(phone),
      emergencyPhone: normalizeBdPhone(emergencyPhone),
      ...(email.trim() ? { email: email.trim().toLowerCase() } : {}),
      ...(documentList.length > 0 ? { supportingDocuments: documentList } : {}),
      allowQueuing,
      admin: {
        fullName: adminFullName.trim(),
        phone: normalizeBdPhone(adminPhone),
        ...(adminEmail.trim() ? { email: adminEmail.trim().toLowerCase() } : {}),
        preferredLocale: adminLocale,
      },
      ...(units.length > 0 ? { careUnits: units.map(toUnitInput) } : {}),
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError(null);
      return;
    }
    setFieldErrors({});

    try {
      const result = await createHospital.mutateAsync(buildPayload());
      setCreated(result);
      toast.success(dict.successTitle);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      const detailErrors = fieldErrorsFrom(error);
      setFieldErrors(detailErrors);
      setFormError(
        Object.keys(detailErrors).length > 0
          ? null
          : messageOf(error, dictionary.admin.errors.generic),
      );
    }
  }

  function resetForm(): void {
    setName('');
    setType('PRIVATE');
    setRegistrationNumber('');
    setAddress('');
    setCity('');
    setDistrict('');
    setDivision('');
    setLatitude('');
    setLongitude('');
    setPhone('');
    setEmergencyPhone('');
    setEmail('');
    setDocuments('');
    setAllowQueuing(true);
    setAdminFullName('');
    setAdminPhone('');
    setAdminEmail('');
    setAdminLocale('en');
    setUnits([]);
    setFieldErrors({});
    setFormError(null);
    setCreated(null);
  }

  if (created) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{dict.successTitle}</CardTitle>
            <CardDescription>
              {dict.successDescription.replace('{name}', created.hospital.name)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">
                  {onboarding.registrationNumber}
                </dt>
                <dd className="font-medium text-slate-900">
                  {created.hospital.registrationNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{dict.adminSection}</dt>
                <dd className="font-medium text-slate-900">
                  {created.owner.fullName} · {created.owner.phone}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{dict.unitsSection}</dt>
                <dd className="font-medium text-slate-900">
                  {dict.successUnits.replace(
                    '{count}',
                    String(created.careUnits.length),
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">
                  {dictionary.hospital.overview.status}
                </dt>
                <dd className="font-medium text-slate-900">
                  {dictionary.hospital.status[created.hospital.status]}
                </dd>
              </div>
            </dl>

            {created.otp ? (
              <FormAlert tone="info">
                {created.otp.devCode
                  ? dict.ownerOtp
                      .replace('{target}', created.otp.target)
                      .replace('{code}', created.otp.devCode)
                  : dict.ownerOtpPlain.replace('{target}', created.otp.target)}
              </FormAlert>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link href={localeHref(locale, routes.admin.hospitals)}>
                  {dict.viewHospitals}
                </Link>
              </Button>
              <Button variant="outline" onClick={resetForm}>
                {dict.createAnother}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{dict.title}</h2>
          <p className="text-sm text-slate-500">{dict.description}</p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href={localeHref(locale, routes.admin.hospitals)}>
            {dict.back}
          </Link>
        </Button>
      </div>

      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-5">
        {formError ? <FormAlert>{formError}</FormAlert> : null}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{dict.hospitalSection}</CardTitle>
            <CardDescription>{dict.hospitalSectionDescription}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="adminHospitalName" label={onboarding.name} error={fieldErrors.name}>
                <Input
                  id="adminHospitalName"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.name)}
                  disabled={createHospital.isPending}
                  required
                />
              </FormField>

              <FormField id="adminHospitalType" label={onboarding.type}>
                <Select
                  id="adminHospitalType"
                  value={type}
                  onChange={(event) => setType(event.target.value as HospitalType)}
                  disabled={createHospital.isPending}
                >
                  {HOSPITAL_TYPES.map((option) => (
                    <option key={option} value={option}>
                      {dictionary.hospital.type[option]}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="adminRegistrationNumber"
                label={onboarding.registrationNumber}
                error={fieldErrors.registrationNumber}
              >
                <Input
                  id="adminRegistrationNumber"
                  value={registrationNumber}
                  onChange={(event) => setRegistrationNumber(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.registrationNumber)}
                  disabled={createHospital.isPending}
                  required
                />
              </FormField>

              <FormField id="adminCity" label={onboarding.city} error={fieldErrors.city}>
                <Input
                  id="adminCity"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.city)}
                  disabled={createHospital.isPending}
                  required
                />
              </FormField>

              <FormField id="adminDistrict" label={onboarding.district} error={fieldErrors.district}>
                <Input
                  id="adminDistrict"
                  value={district}
                  onChange={(event) => setDistrict(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.district)}
                  disabled={createHospital.isPending}
                  required
                />
              </FormField>

              <FormField id="adminDivision" label={onboarding.division} error={fieldErrors.division}>
                <Input
                  id="adminDivision"
                  value={division}
                  onChange={(event) => setDivision(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.division)}
                  disabled={createHospital.isPending}
                  required
                />
              </FormField>
            </div>

            <FormField id="adminAddress" label={onboarding.address} error={fieldErrors.address}>
              <Textarea
                id="adminAddress"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                aria-invalid={Boolean(fieldErrors.address)}
                disabled={createHospital.isPending}
                required
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="adminLatitude" label={onboarding.latitude} error={fieldErrors.latitude}>
                <Input
                  id="adminLatitude"
                  type="number"
                  step="0.000001"
                  value={latitude}
                  onChange={(event) => setLatitude(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.latitude)}
                  disabled={createHospital.isPending}
                />
              </FormField>

              <FormField id="adminLongitude" label={onboarding.longitude} error={fieldErrors.longitude}>
                <Input
                  id="adminLongitude"
                  type="number"
                  step="0.000001"
                  value={longitude}
                  onChange={(event) => setLongitude(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.longitude)}
                  disabled={createHospital.isPending}
                />
              </FormField>

              <FormField
                id="adminHospitalPhone"
                label={onboarding.phone}
                hint={dictionary.auth.register.phoneHint}
                error={fieldErrors.phone}
              >
                <Input
                  id="adminHospitalPhone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  disabled={createHospital.isPending}
                  required
                />
              </FormField>

              <FormField
                id="adminEmergencyPhone"
                label={onboarding.emergencyPhone}
                hint={dictionary.auth.register.phoneHint}
                error={fieldErrors.emergencyPhone}
              >
                <Input
                  id="adminEmergencyPhone"
                  type="tel"
                  inputMode="tel"
                  value={emergencyPhone}
                  onChange={(event) => setEmergencyPhone(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.emergencyPhone)}
                  disabled={createHospital.isPending}
                  required
                />
              </FormField>
            </div>

            <FormField id="adminHospitalEmail" label={onboarding.email} error={fieldErrors.email}>
              <Input
                id="adminHospitalEmail"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                disabled={createHospital.isPending}
              />
            </FormField>

            <FormField
              id="adminDocuments"
              label={onboarding.documents}
              hint={onboarding.documentsHint}
            >
              <Textarea
                id="adminDocuments"
                value={documents}
                onChange={(event) => setDocuments(event.target.value)}
                disabled={createHospital.isPending}
              />
            </FormField>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={allowQueuing}
                onChange={(event) => setAllowQueuing(event.target.checked)}
                disabled={createHospital.isPending}
                className="size-4 rounded border-input"
              />
              {onboarding.allowQueuing}
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{dict.adminSection}</CardTitle>
            <CardDescription>{dict.adminSectionDescription}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="adminOwnerName"
                label={staffDict.fullName}
                error={fieldErrors['admin.fullName']}
              >
                <Input
                  id="adminOwnerName"
                  value={adminFullName}
                  onChange={(event) => setAdminFullName(event.target.value)}
                  aria-invalid={Boolean(fieldErrors['admin.fullName'])}
                  disabled={createHospital.isPending}
                  required
                />
              </FormField>

              <FormField
                id="adminOwnerPhone"
                label={staffDict.phone}
                hint={dictionary.auth.register.phoneHint}
                error={fieldErrors['admin.phone']}
              >
                <Input
                  id="adminOwnerPhone"
                  type="tel"
                  inputMode="tel"
                  value={adminPhone}
                  onChange={(event) => setAdminPhone(event.target.value)}
                  aria-invalid={Boolean(fieldErrors['admin.phone'])}
                  disabled={createHospital.isPending}
                  required
                />
              </FormField>

              <FormField
                id="adminOwnerEmail"
                label={staffDict.email}
                error={fieldErrors['admin.email']}
              >
                <Input
                  id="adminOwnerEmail"
                  type="email"
                  value={adminEmail}
                  onChange={(event) => setAdminEmail(event.target.value)}
                  aria-invalid={Boolean(fieldErrors['admin.email'])}
                  disabled={createHospital.isPending}
                />
              </FormField>

              <FormField id="adminOwnerLocale" label={dict.locale}>
                <Select
                  id="adminOwnerLocale"
                  value={adminLocale}
                  onChange={(event) => setAdminLocale(event.target.value as 'en' | 'bn')}
                  disabled={createHospital.isPending}
                >
                  <option value="en">{dict.localeEn}</option>
                  <option value="bn">{dict.localeBn}</option>
                </Select>
              </FormField>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{dict.unitsSection}</CardTitle>
            <CardDescription>{dict.unitsSectionDescription}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {units.map((unit, index) => (
              <div
                key={unit.key}
                className="space-y-4 rounded-lg border border-slate-200 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-900">
                    {dict.unitTitle.replace('{index}', String(index + 1))}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeUnit(unit.key)}
                    disabled={createHospital.isPending}
                  >
                    {dict.removeUnit}
                  </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    id={`unit-name-${index}`}
                    label={unitsDict.name}
                    error={fieldErrors[`careUnits.${index}.name`]}
                  >
                    <Input
                      id={`unit-name-${index}`}
                      value={unit.name}
                      onChange={(event) => updateUnit(unit.key, { name: event.target.value })}
                      aria-invalid={Boolean(fieldErrors[`careUnits.${index}.name`])}
                      disabled={createHospital.isPending}
                      required
                    />
                  </FormField>

                  <FormField id={`unit-type-${index}`} label={unitsDict.type}>
                    <Select
                      id={`unit-type-${index}`}
                      value={unit.type}
                      onChange={(event) =>
                        updateUnit(unit.key, { type: event.target.value as CareUnitType })
                      }
                      disabled={createHospital.isPending}
                    >
                      {CARE_UNIT_TYPES.map((option) => (
                        <option key={option} value={option}>
                          {dictionary.hospital.unitType[option]}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField id={`unit-floor-${index}`} label={unitsDict.floorBlock}>
                    <Input
                      id={`unit-floor-${index}`}
                      value={unit.floorBlock}
                      onChange={(event) =>
                        updateUnit(unit.key, { floorBlock: event.target.value })
                      }
                      disabled={createHospital.isPending}
                    />
                  </FormField>

                  <FormField
                    id={`unit-price-${index}`}
                    label={unitsDict.price}
                    error={fieldErrors[`careUnits.${index}.pricePerDayMinor`]}
                  >
                    <Input
                      id={`unit-price-${index}`}
                      type="number"
                      min={0}
                      step="0.01"
                      value={unit.price}
                      onChange={(event) => updateUnit(unit.key, { price: event.target.value })}
                      aria-invalid={Boolean(fieldErrors[`careUnits.${index}.pricePerDayMinor`])}
                      disabled={createHospital.isPending}
                      required
                    />
                  </FormField>

                  <FormField
                    id={`unit-total-${index}`}
                    label={unitsDict.totalBeds}
                    error={fieldErrors[`careUnits.${index}.totalBeds`]}
                  >
                    <Input
                      id={`unit-total-${index}`}
                      type="number"
                      min={1}
                      step={1}
                      value={unit.totalBeds}
                      onChange={(event) =>
                        updateUnit(unit.key, { totalBeds: event.target.value })
                      }
                      aria-invalid={Boolean(fieldErrors[`careUnits.${index}.totalBeds`])}
                      disabled={createHospital.isPending}
                      required
                    />
                  </FormField>

                  <FormField
                    id={`unit-available-${index}`}
                    label={unitsDict.availableBeds}
                    error={fieldErrors[`careUnits.${index}.availableBeds`]}
                  >
                    <Input
                      id={`unit-available-${index}`}
                      type="number"
                      min={0}
                      step={1}
                      value={unit.availableBeds}
                      onChange={(event) =>
                        updateUnit(unit.key, { availableBeds: event.target.value })
                      }
                      aria-invalid={Boolean(fieldErrors[`careUnits.${index}.availableBeds`])}
                      disabled={createHospital.isPending}
                      required
                    />
                  </FormField>
                </div>

                <FormField id={`unit-notes-${index}`} label={unitsDict.notes}>
                  <Textarea
                    id={`unit-notes-${index}`}
                    value={unit.notes}
                    onChange={(event) => updateUnit(unit.key, { notes: event.target.value })}
                    disabled={createHospital.isPending}
                  />
                </FormField>
              </div>
            ))}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setUnits((current) => [...current, newUnitDraft()])}
              disabled={createHospital.isPending || units.length >= 20}
            >
              {dict.addUnit}
            </Button>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" asChild>
            <Link href={localeHref(locale, routes.admin.hospitals)}>
              {dictionary.common.cancel}
            </Link>
          </Button>
          <Button type="submit" disabled={createHospital.isPending}>
            {createHospital.isPending ? dict.submitting : dict.submit}
          </Button>
        </div>
      </form>
    </div>
  );
}
