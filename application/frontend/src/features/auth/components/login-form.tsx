'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { fieldErrorsFrom, messageOf, safeRedirectPath } from '@/common/utils/form-error';
import { isEmail, isValidBdPhone, normalizeIdentifier } from '@/common/utils/phone';
import { useLoginMutation, useRequestOtpMutation } from '@/features/auth/api/auth.hooks';
import { writeOtpChallenge } from '@/features/auth/lib/auth-session-storage';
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

export function LoginForm({ next, justReset }: { next?: string; justReset?: boolean }) {
  const { locale, dictionary } = useLocale();
  const { signIn } = useSession();
  const router = useRouter();
  const login = useLoginMutation();
  const requestOtp = useRequestOtpMutation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const busy = login.isPending || requestOtp.isPending;

  function fallbackPath(role: string): string {
    return role === 'PLATFORM_ADMIN'
      ? localeHref(locale, routes.admin.root)
      : localeHref(locale, routes.home);
  }

  function validateIdentifier(): string | null {
    const normalized = normalizeIdentifier(identifier);
    if (!normalized) {
      setFieldErrors({ identifier: dictionary.auth.errors.targetRequired });
      return null;
    }
    if (!isEmail(normalized) && !isValidBdPhone(normalized)) {
      setFieldErrors({ identifier: dictionary.auth.errors.phoneInvalid });
      return null;
    }
    return normalized;
  }

  async function handlePasswordLogin(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const normalized = validateIdentifier();
    if (!normalized) return;
    if (!password) {
      setFieldErrors({ password: dictionary.common.required });
      return;
    }

    try {
      const session = await login.mutateAsync({ identifier: normalized, password });
      signIn(session);
      router.replace(safeRedirectPath(next, fallbackPath(session.user.role)));
    } catch (error) {
      setFieldErrors(fieldErrorsFrom(error));
      setFormError(messageOf(error, dictionary.auth.errors.generic));
    }
  }

  async function handleOtpLogin(): Promise<void> {
    setFormError(null);
    setFieldErrors({});

    const normalized = validateIdentifier();
    if (!normalized) return;

    try {
      const challenge = await requestOtp.mutateAsync({
        target: normalized,
        purpose: 'LOGIN',
      });
      writeOtpChallenge(challenge);
      const params = new URLSearchParams({
        target: challenge.target,
        purpose: 'LOGIN',
        ...(next ? { next } : {}),
      });
      router.push(`${localeHref(locale, routes.verify)}?${params.toString()}`);
    } catch (error) {
      setFieldErrors(fieldErrorsFrom(error));
      setFormError(messageOf(error, dictionary.auth.errors.generic));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{dictionary.auth.login.title}</CardTitle>
        <CardDescription>{dictionary.auth.login.description}</CardDescription>
      </CardHeader>

      <form onSubmit={(event) => void handlePasswordLogin(event)} noValidate>
        <CardContent className="space-y-4">
          {justReset ? (
            <FormAlert tone="success">{dictionary.auth.reset.success}</FormAlert>
          ) : null}
          {formError ? <FormAlert>{formError}</FormAlert> : null}

          <FormField
            id="identifier"
            label={dictionary.auth.login.identifier}
            error={fieldErrors.identifier}
          >
            <Input
              id="identifier"
              name="identifier"
              autoComplete="username"
              placeholder={dictionary.auth.login.identifierPlaceholder}
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              aria-invalid={Boolean(fieldErrors.identifier)}
              disabled={busy}
              required
            />
          </FormField>

          <FormField
            id="password"
            label={dictionary.auth.login.password}
            error={fieldErrors.password}
          >
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              disabled={busy}
              required
            />
          </FormField>

          <div className="flex justify-end">
            <Link
              href={localeHref(locale, routes.forgotPassword)}
              className="text-sm underline underline-offset-4"
            >
              {dictionary.auth.login.forgotPassword}
            </Link>
          </div>

          <Button type="submit" className="w-full" disabled={busy}>
            {login.isPending
              ? dictionary.auth.login.submitting
              : dictionary.auth.login.submit}
          </Button>

          <div className="flex items-center gap-3 text-xs uppercase text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {dictionary.auth.login.otpDivider}
            <span className="h-px flex-1 bg-border" />
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => void handleOtpLogin()}
            disabled={busy}
          >
            {requestOtp.isPending
              ? dictionary.auth.login.otpSending
              : dictionary.auth.login.otpButton}
          </Button>
        </CardContent>
      </form>

      <CardFooter className="justify-center gap-2 text-sm text-muted-foreground">
        {dictionary.auth.login.noAccount}
        <Link
          href={localeHref(locale, routes.register)}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {dictionary.auth.login.createAccount}
        </Link>
      </CardFooter>
    </Card>
  );
}
