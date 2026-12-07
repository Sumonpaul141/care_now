import { HospitalProfileForm } from '@/features/hospital/components/hospital-profile-form';
import { RequireHospitalAdmin } from '@/features/hospital/components/require-hospital-admin';

export default function HospitalProfilePage() {
  return (
    <RequireHospitalAdmin>
      <HospitalProfileForm />
    </RequireHospitalAdmin>
  );
}
