'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { localeHref, routes } from '@/common/constants/routes.constants';
import {
  HOSPITAL_TYPES,
  type HospitalType,
  type RegisterHospitalPayload,
} from '@/common/types/hospital.types';
import { fieldErrorsFrom, messageOf } from '@/common/utils/form-error';
import { isEmail, isValidBdPhone, normalizeBdPhone } from '@/common/utils/phone';
import {
  hospitalKeys,
  useRegisterHospitalMutation,
} from '@/features/hospital/api/hospital.hooks';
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
import { useSession } from '@/shared/providers/session-provider';

export function HospitalOnboardingForm() {
  const { locale, dictionary } = useLocale();
  const { user, refreshSession } = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();
  const register = useRegisterHospitalMutation();

  const [name, setName] = useState('');
  const [type, setType] = useState<HospitalType>('GOVERNMENT');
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

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (name.trim().length < 2) errors.name = dictionary.common.required;
    if (registrationNumber.trim().length < 2)
      errors.registrationNumber = dictionary.common.required;
    if (address.trim().length < 5) errors.address = dictionary.common.required;
    if (city.trim().length < 2) errors.city = dictionary.common.required;
    if (district.trim().length < 2) errors.district = dictionary.common.required;
    if (division.trim().length < 2) errors.division = dictionary.common.required;
    if (!isValidBdPhone(phone)) errors.phone = dictionary.auth.errors.phoneInvalid;
    if (!isValidBdPhone(emergencyPhone))
      errors.emergencyPhone = dictionary.auth.errors.phoneInvalid;
    if (email.trim() && !isEmail(email)) errors.email = dictionary.auth.errors.emailInvalid;

    const lat = latitude.trim();
    if (lat && (Number.isNaN(Number(lat)) || Number(lat) < -90 || Number(lat) > 90)) {
      errors.latitude = dictionary.common.required;
    }
    const lng = longitude.trim();
    if (lng && (Number.isNaN(Number(lng)) || Number(lng) < -180 || Number(lng) > 180)) {
      errors.longitude = dictionary.common.required;
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;

    const documentsList = documents
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .slice(0, 10);

    const payload: RegisterHospitalPayload = {
      name: name.trim(),
      type,
      registrationNumber: registrationNumber.trim(),
      address: address.trim(),
      city: city.trim(),
      district: district.trim(),
      division: division.trim(),
      phone: normalizeBdPhone(phone),
      emergencyPhone: normalizeBdPhone(emergencyPhone),
      allowQueuing,
      ...(latitude.trim() ? { latitude: Number(latitude) } : {}),
      ...(longitude.trim() ? { longitude: Number(longitude) } : {}),
      ...(email.trim() ? { email: email.trim().toLowerCase() } : {}),
      ...(documentsList.length > 0 ? { supportingDocuments: documentsList } : {}),
    };

    try {
      const hospital = await register.mutateAsync(payload);
      // Registration promotes the account to HOSPITAL_ADMIN server-side, so
      // rotate the access token before any administrator-only request runs.
      await refreshSession();
      queryClient.setQueryData(hospitalKeys.mine, hospital);
      toast.success(dictionary.hospital.onboarding.success);
      router.replace(localeHref(locale, routes.hospital.root));
    } catch (error) {
      setFieldErrors(fieldErrorsFrom(error));
      setFormError(messageOf(error, dictionary.hospital.errors.generic));
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {dictionary.hospital.onboarding.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          {dictionary.hospital.onboarding.description}
        </p>
      </div>

      {user && !user.phoneVerified ? (
        <FormAlert tone="info">{dictionary.hospital.onboarding.verifyFirst}</FormAlert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{dictionary.hospital.onboarding.title}</CardTitle>
          <CardDescription>{dictionary.hospital.onboarding.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
            {formError ? <FormAlert>{formError}</FormAlert> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="hospitalName"
                label={dictionary.hospital.onboarding.name}
                error={fieldErrors.name}
              >
                <Input
                  id="hospitalName"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.name)}
                  disabled={register.isPending}
                  required
                />
              </FormField>

              <FormField
                id="hospitalType"
                label={dictionary.hospital.onboarding.type}
              >
                <Select
                  id="hospitalType"
                  value={type}
                  onChange={(event) => setType(event.target.value as HospitalType)}
                  disabled={register.isPending}
                >
                  {HOSPITAL_TYPES.map((option) => (
                    <option key={option} value={option}>
                      {dictionary.hospital.type[option]}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <FormField
              id="registrationNumber"
              label={dictionary.hospital.onboarding.registrationNumber}
              error={fieldErrors.registrationNumber}
            >
              <Input
                id="registrationNumber"
                value={registrationNumber}
                onChange={(event) => setRegistrationNumber(event.target.value)}
                aria-invalid={Boolean(fieldErrors.registrationNumber)}
                disabled={register.isPending}
                required
              />
            </FormField>

            <FormField
              id="address"
              label={dictionary.hospital.onboarding.address}
              error={fieldErrors.address}
            >
              <Textarea
                id="address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                aria-invalid={Boolean(fieldErrors.address)}
                disabled={register.isPending}
                required
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                id="city"
                label={dictionary.hospital.onboarding.city}
                error={fieldErrors.city}
              >
                <Input
                  id="city"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.city)}
                  disabled={register.isPending}
                  required
                />
              </FormField>

              <FormField
                id="district"
                label={dictionary.hospital.onboarding.district}
                error={fieldErrors.district}
              >
                <Input
                  id="district"
                  value={district}
                  onChange={(event) => setDistrict(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.district)}
                  disabled={register.isPending}
                  required
                />
              </FormField>

              <FormField
                id="division"
                label={dictionary.hospital.onboarding.division}
                error={fieldErrors.division}
              >
                <Input
                  id="division"
                  value={division}
                  onChange={(event) => setDivision(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.division)}
                  disabled={register.isPending}
                  required
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="latitude"
                label={dictionary.hospital.onboarding.latitude}
                error={fieldErrors.latitude}
              >
                <Input
                  id="latitude"
                  type="number"
                  step="0.000001"
                  min={-90}
                  max={90}
                  value={latitude}
                  onChange={(event) => setLatitude(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.latitude)}
                  disabled={register.isPending}
                />
              </FormField>

              <FormField
                id="longitude"
                label={dictionary.hospital.onboarding.longitude}
                error={fieldErrors.longitude}
              >
                <Input
                  id="longitude"
                  type="number"
                  step="0.000001"
                  min={-180}
                  max={180}
                  value={longitude}
                  onChange={(event) => setLongitude(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.longitude)}
                  disabled={register.isPending}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="hospitalPhone"
                label={dictionary.hospital.onboarding.phone}
                hint={dictionary.auth.register.phoneHint}
                error={fieldErrors.phone}
              >
                <Input
                  id="hospitalPhone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  disabled={register.isPending}
                  required
                />
              </FormField>

              <FormField
                id="emergencyPhone"
                label={dictionary.hospital.onboarding.emergencyPhone}
                hint={dictionary.auth.register.phoneHint}
                error={fieldErrors.emergencyPhone}
              >
                <Input
                  id="emergencyPhone"
                  type="tel"
                  inputMode="tel"
                  value={emergencyPhone}
                  onChange={(event) => setEmergencyPhone(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.emergencyPhone)}
                  disabled={register.isPending}
                  required
                />
              </FormField>
            </div>

            <FormField
              id="hospitalEmail"
              label={dictionary.hospital.onboarding.email}
              error={fieldErrors.email}
            >
              <Input
                id="hospitalEmail"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                disabled={register.isPending}
              />
            </FormField>

            <FormField
              id="documents"
              label={dictionary.hospital.onboarding.documents}
              hint={dictionary.hospital.onboarding.documentsHint}
            >
              <Textarea
                id="documents"
                value={documents}
                onChange={(event) => setDocuments(event.target.value)}
                disabled={register.isPending}
              />
            </FormField>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={allowQueuing}
                onChange={(event) => setAllowQueuing(event.target.checked)}
                disabled={register.isPending}
                className="size-4 rounded border-input"
              />
              {dictionary.hospital.onboarding.allowQueuing}
            </label>

            <div className="flex justify-end">
              <Button type="submit" disabled={register.isPending}>
                {register.isPending
                  ? dictionary.hospital.onboarding.submitting
                  : dictionary.hospital.onboarding.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
