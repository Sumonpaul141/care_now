'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { localeHref, routes } from '@/common/constants/routes.constants';
import type { OtpChallenge, OtpPurpose } from '@/common/types/auth.types';
import { fieldErrorsFrom, messageOf, safeRedirectPath } from '@/common/utils/form-error';
import { useRequestOtpMutation, useVerifyOtpMutation } from '@/features/auth/api/auth.hooks';
import {
  clearOtpChallenge,
  readOtpChallenge,
  writeOtpChallenge,
  writePasswordReset,
} from '@/features/auth/lib/auth-session-storage';
import { FormAlert } from '@/shared/components/feedback/form-alert';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { useDictionary, useLocale } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';
import { FormField } from '@/shared/components/ui/form-field';

const VERIFIABLE_PURPOSES: OtpPurpose[] = ['REGISTER', 'LOGIN', 'PASSWORD_RESET'];

function asPurpose(value: string): OtpPurpose | null {
  return VERIFIABLE_PURPOSES.includes(value as OtpPurpose) ? (value as OtpPurpose) : null;
}

function startRouteFor(purpose: OtpPurpose | null): string {
  if (purpose === 'LOGIN') return routes.login;
  if (purpose === 'PASSWORD_RESET') return routes.forgotPassword;
  return routes.register;
}

export function VerifyOtpForm({
  target,
  purpose: purposeParam,
  next,
}: {
  target: string;
  purpose: string;
  next?: string;
}) {
  const { locale, dictionary } = useLocale();
  const { signIn, updateUser } = useSession();
  const router = useRouter();
  const verify = useVerifyOtpMutation();
  const requestOtp = useRequestOtpMutation();

  const purpose = asPurpose(purposeParam);
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    const stored = readOtpChallenge();
    if (stored && stored.target === target && stored.purpose === purpose) {
      setChallenge(stored);
    }
  }, [purpose, target]);

  if (!target || !purpose) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{dictionary.auth.verify.title}</CardTitle>
          <CardDescription>{dictionary.auth.verify.missing}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild className="w-full">
            <Link href={localeHref(locale, routes.register)}>
              {dictionary.common.backHome}
            </Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  const activePurpose: OtpPurpose = purpose;

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setResent(false);

    if (!/^\d{6}$/.test(code)) {
      setFieldErrors({ code: dictionary.auth.errors.codeInvalid });
      return;
    }

    try {
      const result = await verify.mutateAsync({ target, purpose: activePurpose, code });

      if (result.tokens && result.user) {
        signIn({ user: result.user, tokens: result.tokens });
        clearOtpChallenge();
        const fallback =
          result.user.role === 'PLATFORM_ADMIN'
            ? localeHref(locale, routes.admin.root)
            : localeHref(locale, routes.home);
        router.replace(safeRedirectPath(next, fallback));
        return;
      }

      if (result.passwordReset) {
        writePasswordReset(result.passwordReset);
        clearOtpChallenge();
        router.replace(localeHref(locale, routes.resetPassword));
        return;
      }

      if (result.user) {
        updateUser(result.user);
        clearOtpChallenge();
        router.replace(localeHref(locale, routes.profile));
        return;
      }

      setFormError(dictionary.auth.errors.generic);
    } catch (error) {
      setFieldErrors(fieldErrorsFrom(error));
      setFormError(messageOf(error, dictionary.auth.errors.generic));
    }
  }

  async function handleResend(): Promise<void> {
    setFormError(null);
    setResent(false);
    try {
      const renewed = await requestOtp.mutateAsync({ target, purpose: activePurpose });
      writeOtpChallenge(renewed);
      setChallenge(renewed);
      setCode('');
      setResent(true);
    } catch (error) {
      setFormError(messageOf(error, dictionary.auth.errors.generic));
    }
  }

  const description = dictionary.auth.verify.description.replace('{target}', target);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{dictionary.auth.verify.title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>

      <form onSubmit={(event) => void handleSubmit(event)} noValidate>
        <CardContent className="space-y-4">
          {challenge?.devCode ? (
            <FormAlert tone="info">
              {dictionary.auth.verify.devCode.replace('{code}', challenge.devCode)}
            </FormAlert>
          ) : null}

          {challenge?.expiresAt ? (
            <p className="text-xs text-muted-foreground">
              {dictionary.auth.verify.expires.replace(
                '{time}',
                new Date(challenge.expiresAt).toLocaleTimeString(locale, {
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              )}
            </p>
          ) : null}

          {resent ? (
            <FormAlert tone="success">{dictionary.auth.verify.resent}</FormAlert>
          ) : null}

          {formError ? <FormAlert>{formError}</FormAlert> : null}

          <FormField
            id="code"
            label={dictionary.auth.verify.code}
            error={fieldErrors.code}
          >
            <Input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              className="text-center text-lg tracking-[0.5em]"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              aria-invalid={Boolean(fieldErrors.code)}
              disabled={verify.isPending}
              required
              autoFocus
            />
          </FormField>

          <Button type="submit" className="w-full" disabled={verify.isPending}>
            {verify.isPending
              ? dictionary.auth.verify.submitting
              : dictionary.auth.verify.submit}
          </Button>

          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => void handleResend()}
            disabled={requestOtp.isPending || verify.isPending}
          >
            {requestOtp.isPending
              ? dictionary.auth.verify.resending
              : dictionary.auth.verify.resend}
          </Button>
        </CardContent>
      </form>

      <CardFooter className="justify-center">
        <Link
          href={localeHref(locale, startRouteFor(activePurpose))}
          className="text-sm underline underline-offset-4"
        >
          {dictionary.auth.verify.changeTarget}
        </Link>
      </CardFooter>
    </Card>
  );
}
