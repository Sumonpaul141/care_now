import { RequireAuth } from '@/features/auth/components/require-auth';
import { AdminShell } from '@/features/admin/components/admin-shell';
import { RequirePlatformAdmin } from '@/features/admin/components/require-platform-admin';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <RequirePlatformAdmin>
        <AdminShell>{children}</AdminShell>
      </RequirePlatformAdmin>
    </RequireAuth>
  );
}
