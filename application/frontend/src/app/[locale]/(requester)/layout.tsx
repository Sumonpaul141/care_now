import { RequireAuth } from '@/features/auth/components/require-auth';
import { SiteFooter } from '@/shared/components/layout/site-footer';
import { SiteHeader } from '@/shared/components/layout/site-header';

export default function RequesterLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">
          <div className="mx-auto w-full max-w-5xl px-6 py-10">{children}</div>
        </main>
        <SiteFooter />
      </div>
    </RequireAuth>
  );
}
