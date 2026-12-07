'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { fieldErrorsFrom, messageOf } from '@/common/utils/form-error';
import { isEmail, isValidBdPhone, normalizeBdPhone } from '@/common/utils/phone';
import { useRegisterMutation } from '@/features/auth/api/auth.hooks';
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

export function RegisterForm({ next }: { next?: string }) {
  const { locale, dictionary } = useLocale();
  const router = useRouter();
  const register = useRegisterMutation();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      errors.fullName = dictionary.auth.errors.fullNameShort;
    }
    if (!isValidBdPhone(phone)) {
      errors.phone = dictionary.auth.errors.phoneInvalid;
    }
    if (email.trim() && !isEmail(email)) {
      errors.email = dictionary.auth.errors.emailInvalid;
    }
    if (password && password.length < 8) {
      errors.password = dictionary.auth.errors.passwordShort;
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;

    try {
      const challenge = await register.mutateAsync({
        fullName: fullName.trim(),
        phone: normalizeBdPhone(phone),
        ...(email.trim() ? { email: email.trim().toLowerCase() } : {}),
        ...(password ? { password } : {}),
        preferredLocale: locale,
      });
      writeOtpChallenge(challenge);
      const params = new URLSearchParams({
        target: challenge.target,
        purpose: 'REGISTER',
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
        <CardTitle>{dictionary.auth.register.title}</CardTitle>
        <CardDescription>{dictionary.auth.register.description}</CardDescription>
      </CardHeader>

      <form onSubmit={(event) => void handleSubmit(event)} noValidate>
        <CardContent className="space-y-4">
          {formError ? <FormAlert>{formError}</FormAlert> : null}

          <FormField
            id="fullName"
            label={dictionary.auth.register.fullName}
            error={fieldErrors.fullName}
          >
            <Input
              id="fullName"
              name="fullName"
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              aria-invalid={Boolean(fieldErrors.fullName)}
              disabled={register.isPending}
              required
            />
          </FormField>

          <FormField
            id="phone"
            label={dictionary.auth.register.phone}
            hint={dictionary.auth.register.phoneHint}
            error={fieldErrors.phone}
          >
            <Input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+8801712345678"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              aria-invalid={Boolean(fieldErrors.phone)}
              disabled={register.isPending}
              required
            />
          </FormField>

          <FormField
            id="email"
            label={dictionary.auth.register.email}
            error={fieldErrors.email}
          >
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              disabled={register.isPending}
            />
          </FormField>

          <FormField
            id="password"
            label={dictionary.auth.register.password}
            hint={dictionary.auth.register.passwordHint}
            error={fieldErrors.password}
          >
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              disabled={register.isPending}
            />
          </FormField>

          <Button type="submit" className="w-full" disabled={register.isPending}>
            {register.isPending
              ? dictionary.auth.register.submitting
              : dictionary.auth.register.submit}
          </Button>
        </CardContent>
      </form>

      <CardFooter className="justify-center gap-2 text-sm text-muted-foreground">
        {dictionary.auth.register.haveAccount}
        <Link
          href={localeHref(locale, routes.login)}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {dictionary.auth.register.loginLink}
        </Link>
      </CardFooter>
    </Card>
  );
}
