import { LoginForm } from '@/features/auth/components/login-form';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string }>;
}) {
  const params = await searchParams;

  return (
    <LoginForm
      next={typeof params.next === 'string' ? params.next : undefined}
      justReset={params.reset === '1'}
    />
  );
}
