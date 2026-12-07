import { VerifyOtpForm } from '@/features/auth/components/verify-otp-form';

export default async function VerifyOtpPage({
  searchParams,
}: {
  searchParams: Promise<{ target?: string; purpose?: string; next?: string }>;
}) {
  const params = await searchParams;

  return (
    <VerifyOtpForm
      target={typeof params.target === 'string' ? params.target : ''}
      purpose={typeof params.purpose === 'string' ? params.purpose : ''}
      next={typeof params.next === 'string' ? params.next : undefined}
    />
  );
}
