'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  HOSPITAL_TYPES,
  type HospitalDto,
  type HospitalType,
  type UpdateHospitalPayload,
} from '@/common/types/hospital.types';
import { fieldErrorsFrom, messageOf } from '@/common/utils/form-error';
import { isEmail, isValidBdPhone, normalizeBdPhone } from '@/common/utils/phone';
import { useMyHospitalQuery, useUpdateHospitalMutation } from '@/features/hospital/api/hospital.hooks';
import { FormAlert } from '@/shared/components/feedback/form-alert';
import { PageLoader } from '@/shared/components/feedback/page-loader';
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
import { useDictionary } from '@/shared/providers/locale-provider';

export interface HospitalProfileUpdate {
  mutateAsync: (payload: UpdateHospitalPayload) => Promise<unknown>;
  isPending: boolean;
}

interface HospitalProfileEditorProps {
  hospital: HospitalDto;
  update: HospitalProfileUpdate;
  heading?: { title: string; description: string };
  successMessage?: string;
  showReviewNotice?: boolean;
}

export function HospitalProfileForm() {
  const hospitalQuery = useMyHospitalQuery();

  if (hospitalQuery.isLoading || !hospitalQuery.data) return <PageLoader />;

  return <HospitalProfileFormLoaded hospital={hospitalQuery.data} />;
}

function HospitalProfileFormLoaded({ hospital }: { hospital: HospitalDto }) {
  const updateHospital = useUpdateHospitalMutation(hospital.id);
  return <HospitalProfileEditor hospital={hospital} update={updateHospital} />;
}

export function HospitalProfileEditor({
  hospital,
  update,
  heading,
  successMessage,
  showReviewNotice = true,
}: HospitalProfileEditorProps) {
  const dictionary = useDictionary();

  const [name, setName] = useState(hospital.name);
  const [type, setType] = useState<HospitalType>(hospital.type);
  const [registrationNumber, setRegistrationNumber] = useState(hospital.registrationNumber);
  const [address, setAddress] = useState(hospital.address);
  const [city, setCity] = useState(hospital.city);
  const [district, setDistrict] = useState(hospital.district);
  const [division, setDivision] = useState(hospital.division);
  const [latitude, setLatitude] = useState(hospital.latitude?.toString() ?? '');
  const [longitude, setLongitude] = useState(hospital.longitude?.toString() ?? '');
  const [phone, setPhone] = useState(hospital.phone);
  const [emergencyPhone, setEmergencyPhone] = useState(hospital.emergencyPhone);
  const [email, setEmail] = useState(hospital.email ?? '');
  const [documents, setDocuments] = useState((hospital.supportingDocuments ?? []).join('\n'));
  const [allowQueuing, setAllowQueuing] = useState(hospital.allowQueuing);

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

    if (latitude.trim()) {
      const value = Number(latitude);
      if (Number.isNaN(value) || value < -90 || value > 90) {
        errors.latitude = dictionary.common.required;
      }
    }
    if (longitude.trim()) {
      const value = Number(longitude);
      if (Number.isNaN(value) || value < -180 || value > 180) {
        errors.longitude = dictionary.common.required;
      }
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

    const payload: UpdateHospitalPayload = {
      name: name.trim(),
      type,
      registrationNumber: registrationNumber.trim(),
      address: address.trim(),
      city: city.trim(),
      district: district.trim(),
      division: division.trim(),
      latitude: latitude.trim() ? Number(latitude) : null,
      longitude: longitude.trim() ? Number(longitude) : null,
      phone: normalizeBdPhone(phone),
      emergencyPhone: normalizeBdPhone(emergencyPhone),
      email: email.trim() ? email.trim().toLowerCase() : null,
      supportingDocuments: documentsList.length > 0 ? documentsList : null,
      allowQueuing,
    };

    try {
      await update.mutateAsync(payload);
      toast.success(successMessage ?? dictionary.hospital.profile.success);
    } catch (error) {
      setFieldErrors(fieldErrorsFrom(error));
      setFormError(messageOf(error, dictionary.hospital.errors.generic));
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {heading?.title ?? dictionary.hospital.profile.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          {heading?.description ?? dictionary.hospital.profile.description}
        </p>
      </div>

      {showReviewNotice ? (
        <FormAlert tone="info">{dictionary.hospital.profile.reviewNotice}</FormAlert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {heading?.title ?? dictionary.hospital.profile.title}
          </CardTitle>
          <CardDescription>
            {heading?.description ?? dictionary.hospital.profile.description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
            {formError ? <FormAlert>{formError}</FormAlert> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="profileName"
                label={dictionary.hospital.onboarding.name}
                error={fieldErrors.name}
              >
                <Input
                  id="profileName"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.name)}
                  disabled={update.isPending}
                  required
                />
              </FormField>

              <FormField id="profileType" label={dictionary.hospital.onboarding.type}>
                <Select
                  id="profileType"
                  value={type}
                  onChange={(event) => setType(event.target.value as HospitalType)}
                  disabled={update.isPending}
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
              id="profileRegistrationNumber"
              label={dictionary.hospital.onboarding.registrationNumber}
              error={fieldErrors.registrationNumber}
            >
              <Input
                id="profileRegistrationNumber"
                value={registrationNumber}
                onChange={(event) => setRegistrationNumber(event.target.value)}
                aria-invalid={Boolean(fieldErrors.registrationNumber)}
                disabled={update.isPending}
                required
              />
            </FormField>

            <FormField
              id="profileAddress"
              label={dictionary.hospital.onboarding.address}
              error={fieldErrors.address}
            >
              <Textarea
                id="profileAddress"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                aria-invalid={Boolean(fieldErrors.address)}
                disabled={update.isPending}
                required
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                id="profileCity"
                label={dictionary.hospital.onboarding.city}
                error={fieldErrors.city}
              >
                <Input
                  id="profileCity"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.city)}
                  disabled={update.isPending}
                  required
                />
              </FormField>

              <FormField
                id="profileDistrict"
                label={dictionary.hospital.onboarding.district}
                error={fieldErrors.district}
              >
                <Input
                  id="profileDistrict"
                  value={district}
                  onChange={(event) => setDistrict(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.district)}
                  disabled={update.isPending}
                  required
                />
              </FormField>

              <FormField
                id="profileDivision"
                label={dictionary.hospital.onboarding.division}
                error={fieldErrors.division}
              >
                <Input
                  id="profileDivision"
                  value={division}
                  onChange={(event) => setDivision(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.division)}
                  disabled={update.isPending}
                  required
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="profileLatitude"
                label={dictionary.hospital.onboarding.latitude}
                error={fieldErrors.latitude}
              >
                <Input
                  id="profileLatitude"
                  type="number"
                  step="0.000001"
                  min={-90}
                  max={90}
                  value={latitude}
                  onChange={(event) => setLatitude(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.latitude)}
                  disabled={update.isPending}
                />
              </FormField>

              <FormField
                id="profileLongitude"
                label={dictionary.hospital.onboarding.longitude}
                error={fieldErrors.longitude}
              >
                <Input
                  id="profileLongitude"
                  type="number"
                  step="0.000001"
                  min={-180}
                  max={180}
                  value={longitude}
                  onChange={(event) => setLongitude(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.longitude)}
                  disabled={update.isPending}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="profilePhone"
                label={dictionary.hospital.onboarding.phone}
                hint={dictionary.auth.register.phoneHint}
                error={fieldErrors.phone}
              >
                <Input
                  id="profilePhone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  disabled={update.isPending}
                  required
                />
              </FormField>

              <FormField
                id="profileEmergencyPhone"
                label={dictionary.hospital.onboarding.emergencyPhone}
                hint={dictionary.auth.register.phoneHint}
                error={fieldErrors.emergencyPhone}
              >
                <Input
                  id="profileEmergencyPhone"
                  type="tel"
                  inputMode="tel"
                  value={emergencyPhone}
                  onChange={(event) => setEmergencyPhone(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.emergencyPhone)}
                  disabled={update.isPending}
                  required
                />
              </FormField>
            </div>

            <FormField
              id="profileEmail"
              label={dictionary.hospital.onboarding.email}
              error={fieldErrors.email}
            >
              <Input
                id="profileEmail"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                disabled={update.isPending}
              />
            </FormField>

            <FormField
              id="profileDocuments"
              label={dictionary.hospital.onboarding.documents}
              hint={dictionary.hospital.onboarding.documentsHint}
            >
              <Textarea
                id="profileDocuments"
                value={documents}
                onChange={(event) => setDocuments(event.target.value)}
                disabled={update.isPending}
              />
            </FormField>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={allowQueuing}
                onChange={(event) => setAllowQueuing(event.target.checked)}
                disabled={update.isPending}
                className="size-4 rounded border-input"
              />
              {dictionary.hospital.onboarding.allowQueuing}
            </label>

            <div className="flex justify-end">
              <Button type="submit" disabled={update.isPending}>
                {update.isPending
                  ? dictionary.hospital.profile.submitting
                  : dictionary.hospital.profile.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
