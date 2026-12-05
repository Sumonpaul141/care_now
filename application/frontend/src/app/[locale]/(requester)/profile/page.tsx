import { ProfileView } from '@/features/auth/components/profile-view';
import { HospitalEntryCard } from '@/features/hospital/components/hospital-entry-card';

export default function ProfilePage() {
  return <ProfileView headerSlot={<HospitalEntryCard />} />;
}
