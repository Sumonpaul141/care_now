import { RegisterForm } from '@/features/auth/components/register-form';

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;

  return <RegisterForm next={typeof params.next === 'string' ? params.next : undefined} />;
}
