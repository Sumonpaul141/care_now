import { RequireAuth } from '@/features/auth/components/require-auth';
import { HospitalShell } from '@/features/hospital/components/hospital-shell';

export default function HospitalLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <HospitalShell>{children}</HospitalShell>
    </RequireAuth>
  );
}
