'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type {
  CreatedHospitalStaffDto,
  HospitalStaffDto,
  HospitalStaffRole,
} from '@/common/types/hospital.types';
import type { Dictionary } from '@/common/i18n/config';
import { fieldErrorsFrom, messageOf } from '@/common/utils/form-error';
import { isEmail, isValidBdPhone, normalizeBdPhone } from '@/common/utils/phone';
import {
  useCreateStaffMutation,
  useHospitalStaffQuery,
  useMyHospitalQuery,
  useUpdateStaffMutation,
} from '@/features/hospital/api/hospital.hooks';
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
import { useDictionary } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';

function otpMessage(result: CreatedHospitalStaffDto, dictionary: Dictionary): string | null {
  const otp = result.otp;
  if (!otp) return null;
  if (otp.devCode) {
    return dictionary.hospital.staff.otpNotice
      .replace('{target}', otp.target)
      .replace('{code}', otp.devCode);
  }
  return dictionary.hospital.staff.otpNoticePlain.replace('{target}', otp.target);
}

export function StaffManager() {
  const dictionary = useDictionary();
  const { user } = useSession();
  const hospitalQuery = useMyHospitalQuery();
  const hospitalId = hospitalQuery.data?.id;
  const staffQuery = useHospitalStaffQuery(hospitalId);

  if (hospitalQuery.isLoading || !hospitalId) return <PageLoader />;

  return (
    <StaffManagerInner
      hospitalId={hospitalId}
      staff={staffQuery.data ?? []}
      loading={staffQuery.isLoading}
      error={staffQuery.isError}
      currentUserId={user?.id ?? null}
      dictionary={dictionary}
    />
  );
}

function StaffManagerInner({
  hospitalId,
  staff,
  loading,
  error,
  currentUserId,
  dictionary,
}: {
  hospitalId: string;
  staff: HospitalStaffDto[];
  loading: boolean;
  error: boolean;
  currentUserId: string | null;
  dictionary: Dictionary;
}) {
  const createStaff = useCreateStaffMutation(hospitalId);
  const updateStaff = useUpdateStaffMutation(hospitalId);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<HospitalStaffRole>('COORDINATOR');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (fullName.trim().length < 2) errors.fullName = dictionary.common.required;
    if (!isValidBdPhone(phone)) errors.phone = dictionary.auth.errors.phoneInvalid;
    if (email.trim() && !isEmail(email)) errors.email = dictionary.auth.errors.emailInvalid;
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);
    setOtpNotice(null);
    if (!validate()) return;

    try {
      const result = await createStaff.mutateAsync({
        fullName: fullName.trim(),
        phone: normalizeBdPhone(phone),
        role,
        ...(email.trim() ? { email: email.trim().toLowerCase() } : {}),
      });
      setOtpNotice(otpMessage(result, dictionary));
      setFullName('');
      setPhone('');
      setEmail('');
      setRole('COORDINATOR');
      toast.success(dictionary.hospital.staff.created);
    } catch (err) {
      setFieldErrors(fieldErrorsFrom(err));
      setFormError(messageOf(err, dictionary.hospital.errors.generic));
    }
  }

  async function toggleActive(member: HospitalStaffDto): Promise<void> {
    try {
      await updateStaff.mutateAsync({
        staffId: member.id,
        payload: { isActive: !member.isActive },
      });
      toast.success(dictionary.hospital.staff.updated);
    } catch (err) {
      toast.error(messageOf(err, dictionary.hospital.errors.generic));
    }
  }

  const pendingStaffId = updateStaff.isPending ? updateStaff.variables?.staffId : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{dictionary.hospital.staff.title}</h1>
        <p className="text-sm text-muted-foreground">
          {dictionary.hospital.staff.description}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{dictionary.hospital.staff.addTitle}</CardTitle>
          <CardDescription>{dictionary.hospital.staff.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(event) => void handleCreate(event)} noValidate className="space-y-4">
            {formError ? <FormAlert>{formError}</FormAlert> : null}
            {otpNotice ? <FormAlert tone="success">{otpNotice}</FormAlert> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="staffFullName"
                label={dictionary.hospital.staff.fullName}
                error={fieldErrors.fullName}
              >
                <Input
                  id="staffFullName"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  disabled={createStaff.isPending}
                  required
                />
              </FormField>

              <FormField
                id="staffPhone"
                label={dictionary.hospital.staff.phone}
                hint={dictionary.auth.register.phoneHint}
                error={fieldErrors.phone}
              >
                <Input
                  id="staffPhone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  disabled={createStaff.isPending}
                  required
                />
              </FormField>

              <FormField
                id="staffEmail"
                label={dictionary.hospital.staff.email}
                error={fieldErrors.email}
              >
                <Input
                  id="staffEmail"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.email)}
                  disabled={createStaff.isPending}
                />
              </FormField>

              <FormField id="staffRole" label={dictionary.hospital.staff.role}>
                <Select
                  id="staffRole"
                  value={role}
                  onChange={(event) => setRole(event.target.value as HospitalStaffRole)}
                  disabled={createStaff.isPending}
                >
                  <option value="COORDINATOR">{dictionary.hospital.staffRole.COORDINATOR}</option>
                  <option value="ADMIN">{dictionary.hospital.staffRole.ADMIN}</option>
                </Select>
              </FormField>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={createStaff.isPending}>
                {createStaff.isPending
                  ? dictionary.hospital.staff.adding
                  : dictionary.hospital.staff.add}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{dictionary.hospital.staff.title}</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <PageLoader />
          ) : error ? (
            <FormAlert>{dictionary.hospital.errors.loadFailed}</FormAlert>
          ) : staff.length === 0 ? (
            <p className="text-sm text-muted-foreground">{dictionary.hospital.staff.empty}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">{dictionary.hospital.staff.name}</th>
                    <th className="py-2 pr-4 font-medium">{dictionary.hospital.staff.phone}</th>
                    <th className="py-2 pr-4 font-medium">{dictionary.hospital.staff.role}</th>
                    <th className="py-2 pr-4 font-medium">{dictionary.hospital.staff.status}</th>
                    <th className="py-2 text-right font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {staff.map((member) => {
                    const isSelf = member.userId === currentUserId;
                    const pending = pendingStaffId === member.id;
                    return (
                      <tr key={member.id} className="border-b last:border-0">
                        <td className="py-3 pr-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{member.fullName}</span>
                            {isSelf ? (
                              <Badge tone="info">{dictionary.hospital.staff.you}</Badge>
                            ) : null}
                          </div>
                          {member.email ? (
                            <p className="text-xs text-muted-foreground">{member.email}</p>
                          ) : null}
                        </td>
                        <td className="py-3 pr-4">
                          <div>{member.phone}</div>
                          <p className="text-xs text-muted-foreground">
                            {member.phoneVerified
                              ? dictionary.hospital.staff.phoneVerified
                              : dictionary.hospital.staff.phonePending}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          {dictionary.hospital.staffRole[member.role]}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge tone={member.isActive ? 'success' : 'neutral'}>
                            {member.isActive
                              ? dictionary.hospital.staff.active
                              : dictionary.hospital.staff.inactive}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void toggleActive(member)}
                            disabled={pending || (isSelf && member.isActive)}
                          >
                            {pending
                              ? dictionary.common.saving
                              : member.isActive
                                ? dictionary.hospital.staff.deactivate
                                : dictionary.hospital.staff.activate}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
