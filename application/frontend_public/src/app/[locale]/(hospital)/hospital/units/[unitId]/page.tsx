import { CareUnitDetailView } from '@/features/hospital/components/care-unit-detail-view';

export default async function HospitalUnitDetailPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;
  return <CareUnitDetailView unitId={unitId} />;
}
