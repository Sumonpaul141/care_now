import { AdminHospitalEditView } from '@/features/admin/components/admin-hospital-edit-view';

export default async function AdminEditHospitalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminHospitalEditView hospitalId={id} />;
}
