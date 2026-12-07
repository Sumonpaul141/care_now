'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { localeHref, routes } from '@/common/constants/routes.constants';
import type { OtpChallenge } from '@/common/types/auth.types';
import { fieldErrorsFrom, messageOf } from '@/common/utils/form-error';
import { isEmail, isValidBdPhone, normalizeBdPhone } from '@/common/utils/phone';
import {
  useRequestContactChangeMutation,
  useUpdateProfileMutation,
  useVerifyOtpMutation,
} from '@/features/auth/api/auth.hooks';
import {
  clearOtpChallenge,
  writeOtpChallenge,
} from '@/features/auth/lib/auth-session-storage';
import { FormAlert } from '@/shared/components/feedback/form-alert';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { Select } from '@/shared/components/ui/select';
import { useDictionary, useLocale } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';
import { FormField } from '@/shared/components/ui/form-field';

function VerifiedBadge({ verified }: { verified: boolean }) {
  const dictionary = useDictionary();
  return (
    <span
      className={
        verified
          ? 'rounded-full bg-emerald-600/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400'
          : 'rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground'
      }
    >
      {verified ? dictionary.profile.verified : dictionary.profile.unverified}
    </span>
  );
}

export function ProfileView({ headerSlot }: { headerSlot?: React.ReactNode }) {
  const { locale, dictionary } = useLocale();
  const { user, updateUser, signOut } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const updateProfile = useUpdateProfileMutation();
  const requestContactChange = useRequestContactChangeMutation();
  const verifyContact = useVerifyOtpMutation();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [preferredLocale, setPreferredLocale] = useState(user?.preferredLocale ?? locale);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});

  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactErrors, setContactErrors] = useState<Record<string, string>>({});
  const [contactMessage, setContactMessage] = useState<string | null>(null);
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [code, setCode] = useState('');

  if (!user) return null;

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setProfileErrors({});

    if (fullName.trim().length < 2) {
      setProfileErrors({ fullName: dictionary.auth.errors.fullNameShort });
      return;
    }

    try {
      const updated = await updateProfile.mutateAsync({
        fullName: fullName.trim(),
        preferredLocale,
      });
      updateUser(updated);
      toast.success(dictionary.profile.saved);

      if (updated.preferredLocale !== locale) {
        const rest = pathname.replace(/^\/(en|bn)(?=\/|$)/, '');
        router.replace(`/${updated.preferredLocale}${rest}`);
        return;
      }
      setFullName(updated.fullName);
    } catch (error) {
      setProfileErrors(fieldErrorsFrom(error));
      toast.error(messageOf(error, dictionary.auth.errors.generic));
    }
  }

  async function handleRequestContact(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setContactErrors({});
    setContactMessage(null);

    const phone = contactPhone.trim() ? normalizeBdPhone(contactPhone) : undefined;
    const email = contactEmail.trim() ? contactEmail.trim().toLowerCase() : undefined;
    const errors: Record<string, string> = {};

    if (!phone && !email) {
      errors.phone = dictionary.auth.errors.targetRequired;
    }
    if (phone && !isValidBdPhone(phone)) {
      errors.phone = dictionary.auth.errors.phoneInvalid;
    }
    if (email && !isEmail(email)) {
      errors.email = dictionary.auth.errors.emailInvalid;
    }
    if (Object.keys(errors).length > 0) {
      setContactErrors(errors);
      return;
    }

    try {
      const issued = await requestContactChange.mutateAsync({
        ...(phone ? { phone } : {}),
        ...(email ? { email } : {}),
      });
      writeOtpChallenge(issued);
      setChallenge(issued);
      setPendingTarget(issued.target);
      setCode('');
    } catch (error) {
      setContactErrors(fieldErrorsFrom(error));
      toast.error(messageOf(error, dictionary.auth.errors.generic));
    }
  }

  async function handleVerifyContact(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setContactErrors({});

    if (!pendingTarget || !/^\d{6}$/.test(code)) {
      setContactErrors({ code: dictionary.auth.errors.codeInvalid });
      return;
    }

    try {
      const result = await verifyContact.mutateAsync({
        target: pendingTarget,
        purpose: 'CONTACT_CHANGE',
        code,
      });
      if (result.user) {
        updateUser(result.user);
        clearOtpChallenge();
        setChallenge(null);
        setPendingTarget(null);
        setCode('');
        setContactPhone('');
        setContactEmail('');
        setContactMessage(dictionary.profile.contactUpdated);
        toast.success(dictionary.profile.contactUpdated);
      }
    } catch (error) {
      setContactErrors(fieldErrorsFrom(error));
      toast.error(messageOf(error, dictionary.auth.errors.generic));
    }
  }

  function cancelContactChange(): void {
    clearOtpChallenge();
    setChallenge(null);
    setPendingTarget(null);
    setCode('');
    setContactErrors({});
  }

  async function handleSignOut(): Promise<void> {
    await signOut();
    router.replace(localeHref(locale, routes.home));
  }

  const memberSince = new Date(user.createdAt).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{dictionary.profile.title}</h1>
          <p className="text-sm text-muted-foreground">{dictionary.profile.description}</p>
        </div>
        <Button variant="outline" onClick={() => void handleSignOut()}>
          {dictionary.profile.logout}
        </Button>
      </div>

      {headerSlot}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{dictionary.profile.account}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{dictionary.profile.fullName}</span>
              <span className="font-medium">{user.fullName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{dictionary.profile.role}</span>
              <span className="font-medium">{dictionary.profile.roles[user.role]}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">{dictionary.profile.phone}</span>
              <span className="flex items-center gap-2 font-medium">
                {user.phone}
                <VerifiedBadge verified={user.phoneVerified} />
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">{dictionary.profile.email}</span>
              <span className="flex items-center gap-2 font-medium">
                {user.email ?? dictionary.profile.notProvided}
                {user.email ? <VerifiedBadge verified={user.emailVerified} /> : null}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{dictionary.profile.memberSince}</span>
              <span className="font-medium">{memberSince}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{dictionary.profile.editTitle}</CardTitle>
          </CardHeader>
          <form onSubmit={(event) => void handleProfileSubmit(event)} noValidate>
            <CardContent className="space-y-4">
              <FormField
                id="profileFullName"
                label={dictionary.profile.fullName}
                error={profileErrors.fullName}
              >
                <Input
                  id="profileFullName"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  aria-invalid={Boolean(profileErrors.fullName)}
                  disabled={updateProfile.isPending}
                  required
                />
              </FormField>

              <FormField id="preferredLocale" label={dictionary.profile.locale}>
                <Select
                  id="preferredLocale"
                  value={preferredLocale}
                  onChange={(event) => setPreferredLocale(event.target.value)}
                  disabled={updateProfile.isPending}
                >
                  <option value="en">{dictionary.profile.localeEn}</option>
                  <option value="bn">{dictionary.profile.localeBn}</option>
                </Select>
              </FormField>

              <Button type="submit" disabled={updateProfile.isPending}>
                {updateProfile.isPending
                  ? dictionary.profile.saving
                  : dictionary.profile.save}
              </Button>
            </CardContent>
          </form>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{dictionary.profile.contactTitle}</CardTitle>
          <CardDescription>{dictionary.profile.contactDescription}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {contactMessage ? <FormAlert tone="success">{contactMessage}</FormAlert> : null}

          {challenge && pendingTarget ? (
            <form onSubmit={(event) => void handleVerifyContact(event)} className="space-y-4" noValidate>
              <p className="text-sm">
                {dictionary.auth.verify.description.replace('{target}', pendingTarget)}
              </p>
              {challenge.devCode ? (
                <FormAlert tone="info">
                  {dictionary.auth.verify.devCode.replace('{code}', challenge.devCode)}
                </FormAlert>
              ) : null}
              <FormField
                id="contactCode"
                label={dictionary.profile.contactCode}
                error={contactErrors.code}
              >
                <Input
                  id="contactCode"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  className="max-w-48 text-center text-lg tracking-[0.5em]"
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  aria-invalid={Boolean(contactErrors.code)}
                  disabled={verifyContact.isPending}
                  required
                />
              </FormField>
              <div className="flex gap-2">
                <Button type="submit" disabled={verifyContact.isPending}>
                  {verifyContact.isPending
                    ? dictionary.profile.verifying
                    : dictionary.profile.verifyContact}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={cancelContactChange}
                  disabled={verifyContact.isPending}
                >
                  {dictionary.common.backHome}
                </Button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={(event) => void handleRequestContact(event)}
              className="space-y-4"
              noValidate
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="contactPhone"
                  label={dictionary.profile.contactPhone}
                  error={contactErrors.phone}
                >
                  <Input
                    id="contactPhone"
                    type="tel"
                    inputMode="tel"
                    placeholder="+8801712345678"
                    value={contactPhone}
                    onChange={(event) => setContactPhone(event.target.value)}
                    aria-invalid={Boolean(contactErrors.phone)}
                    disabled={requestContactChange.isPending}
                  />
                </FormField>

                <FormField
                  id="contactEmail"
                  label={dictionary.profile.contactEmail}
                  error={contactErrors.email}
                >
                  <Input
                    id="contactEmail"
                    type="email"
                    value={contactEmail}
                    onChange={(event) => setContactEmail(event.target.value)}
                    aria-invalid={Boolean(contactErrors.email)}
                    disabled={requestContactChange.isPending}
                  />
                </FormField>
              </div>

              <Button type="submit" variant="outline" disabled={requestContactChange.isPending}>
                {requestContactChange.isPending
                  ? dictionary.profile.sendingCode
                  : dictionary.profile.sendCode}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
