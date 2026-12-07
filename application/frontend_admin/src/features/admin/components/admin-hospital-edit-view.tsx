'use client';

import Link from 'next/link';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { useUpdateAdminHospitalMutation, useAdminHospitalQuery } from '@/features/admin/api/admin.hooks';
import { HospitalProfileEditor } from '@/features/hospital/components/hospital-profile-form';
import { FormAlert } from '@/shared/components/feedback/form-alert';
import { PageLoader } from '@/shared/components/feedback/page-loader';
import { Button } from '@/shared/components/ui/button';
import { useDictionary, useLocale } from '@/shared/providers/locale-provider';

export function AdminHospitalEditView({ hospitalId }: { hospitalId: string }) {
  const { locale, dictionary } = useLocale();
  const dict = dictionary.admin.hospitals.editPage;

  const hospitalQuery = useAdminHospitalQuery(hospitalId);
  const updateHospital = useUpdateAdminHospitalMutation(hospitalId);

  if (hospitalQuery.isLoading) return <PageLoader />;

  if (hospitalQuery.isError || !hospitalQuery.data) {
    return (
      <div className="space-y-4">
        <FormAlert>{dict.loadFailed}</FormAlert>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void hospitalQuery.refetch()}>
            {dictionary.common.retry}
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link href={localeHref(locale, routes.admin.hospitals)}>{dict.back}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <Button variant="ghost" size="sm" asChild>
          <Link href={localeHref(locale, routes.admin.hospitals)}>{dict.back}</Link>
        </Button>
      </div>

      <HospitalProfileEditor
        hospital={hospitalQuery.data}
        update={updateHospital}
        heading={{ title: dict.title, description: dict.description }}
        successMessage={dict.success}
        showReviewNotice={false}
      />
    </div>
  );
}
