import { CareUnitDetailView } from '@/features/search/components/care-unit-detail-view';

export default async function SearchUnitDetailPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-8">
      <CareUnitDetailView unitId={unitId} />
    </div>
  );
}
