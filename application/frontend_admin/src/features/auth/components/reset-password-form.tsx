'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { localeHref, routes } from '@/common/constants/routes.constants';
import type { PasswordResetIssued } from '@/common/types/auth.types';
import { fieldErrorsFrom, messageOf } from '@/common/utils/form-error';
import { useResetPasswordMutation } from '@/features/auth/api/auth.hooks';
import {
  clearPasswordReset,
  readPasswordReset,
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
import { FormField } from '@/shared/components/ui/form-field';

export function ResetPasswordForm() {
  const { locale, dictionary } = useLocale();
  const router = useRouter();
  const resetPassword = useResetPasswordMutation();

  const [issued, setIssued] = useState<PasswordResetIssued | null>(null);
  const [checked, setChecked] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setIssued(readPasswordReset());
    setChecked(true);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (newPassword.length < 8) {
      setFieldErrors({ newPassword: dictionary.auth.errors.passwordShort });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFieldErrors({ confirmPassword: dictionary.auth.reset.passwordMismatch });
      return;
    }
    if (!issued) return;

    try {
      await resetPassword.mutateAsync({
        resetToken: issued.resetToken,
        newPassword,
      });
      clearPasswordReset();
      router.replace(`${localeHref(locale, routes.login)}?reset=1`);
    } catch (error) {
      setFieldErrors(fieldErrorsFrom(error));
      setFormError(messageOf(error, dictionary.auth.errors.generic));
    }
  }

  if (checked && !issued) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{dictionary.auth.reset.title}</CardTitle>
          <CardDescription>{dictionary.auth.reset.missing}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild className="w-full">
            <Link href={localeHref(locale, routes.forgotPassword)}>
              {dictionary.auth.forgot.submit}
            </Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{dictionary.auth.reset.title}</CardTitle>
        <CardDescription>{dictionary.auth.reset.description}</CardDescription>
      </CardHeader>

      <form onSubmit={(event) => void handleSubmit(event)} noValidate>
        <CardContent className="space-y-4">
          {formError ? <FormAlert>{formError}</FormAlert> : null}

          <FormField
            id="newPassword"
            label={dictionary.auth.reset.newPassword}
            error={fieldErrors.newPassword}
          >
            <Input
              id="newPassword"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.newPassword)}
              disabled={resetPassword.isPending}
              required
            />
          </FormField>

          <FormField
            id="confirmPassword"
            label={dictionary.auth.reset.confirmPassword}
            error={fieldErrors.confirmPassword}
          >
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              disabled={resetPassword.isPending}
              required
            />
          </FormField>

          <Button
            type="submit"
            className="w-full"
            disabled={resetPassword.isPending || !issued}
          >
            {resetPassword.isPending
              ? dictionary.auth.reset.submitting
              : dictionary.auth.reset.submit}
          </Button>
        </CardContent>
      </form>
    </Card>
  );
}
