import { ReserveUnitView } from '@/features/search/components/reserve-unit-view';

export default async function ReservePage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;
  return <ReserveUnitView unitId={unitId} />;
}
