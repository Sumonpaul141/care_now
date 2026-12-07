import { RequireHospitalAdmin } from '@/features/hospital/components/require-hospital-admin';
import { StaffManager } from '@/features/hospital/components/staff-manager';

export default function HospitalStaffPage() {
  return (
    <RequireHospitalAdmin>
      <StaffManager />
    </RequireHospitalAdmin>
  );
}
