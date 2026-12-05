'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { fieldErrorsFrom, messageOf } from '@/common/utils/form-error';
import { isEmail, isValidBdPhone, normalizeOtpTarget } from '@/common/utils/phone';
import { useRequestOtpMutation } from '@/features/auth/api/auth.hooks';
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
import { FormField } from '@/shared/components/ui/form-field';

export function ForgotPasswordForm() {
  const { locale, dictionary } = useLocale();
  const router = useRouter();
  const requestOtp = useRequestOtpMutation();

  const [target, setTarget] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const normalized = normalizeOtpTarget(target);
    if (!normalized) {
      setFieldErrors({ target: dictionary.auth.errors.targetRequired });
      return;
    }
    if (!isEmail(normalized) && !isValidBdPhone(normalized)) {
      setFieldErrors({ target: dictionary.auth.errors.phoneInvalid });
      return;
    }

    try {
      const challenge = await requestOtp.mutateAsync({
        target: normalized,
        purpose: 'PASSWORD_RESET',
      });
      writeOtpChallenge(challenge);
      const params = new URLSearchParams({
        target: challenge.target,
        purpose: 'PASSWORD_RESET',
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
        <CardTitle>{dictionary.auth.forgot.title}</CardTitle>
        <CardDescription>{dictionary.auth.forgot.description}</CardDescription>
      </CardHeader>

      <form onSubmit={(event) => void handleSubmit(event)} noValidate>
        <CardContent className="space-y-4">
          {formError ? <FormAlert>{formError}</FormAlert> : null}

          <FormField
            id="target"
            label={dictionary.auth.forgot.target}
            error={fieldErrors.target}
          >
            <Input
              id="target"
              name="target"
              autoComplete="username"
              placeholder={dictionary.auth.login.identifierPlaceholder}
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              aria-invalid={Boolean(fieldErrors.target)}
              disabled={requestOtp.isPending}
              required
            />
          </FormField>

          <Button type="submit" className="w-full" disabled={requestOtp.isPending}>
            {requestOtp.isPending
              ? dictionary.auth.forgot.submitting
              : dictionary.auth.forgot.submit}
          </Button>
        </CardContent>
      </form>

      <CardFooter className="justify-center gap-2 text-sm text-muted-foreground">
        {dictionary.auth.forgot.remembered}
        <Link
          href={localeHref(locale, routes.login)}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {dictionary.auth.forgot.loginLink}
        </Link>
      </CardFooter>
    </Card>
  );
}
