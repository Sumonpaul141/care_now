'use client';

import { PageLoader } from '@/shared/components/feedback/page-loader';
import { Card, CardContent } from '@/shared/components/ui/card';
import { useDictionary } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';

/** Hides administrator-only hospital screens from coordinators. */
export function RequireHospitalAdmin({ children }: { children: React.ReactNode }) {
  const dictionary = useDictionary();
  const { user, status } = useSession();

  if (status !== 'authenticated') return <PageLoader />;

  if (user?.role !== 'HOSPITAL_ADMIN') {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          {dictionary.hospital.errors.adminOnly}
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
}
