import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { CareUnitType, PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

const ALL_UNIT_TYPES = [
  CareUnitType.ICU,
  CareUnitType.CCU,
  CareUnitType.NICU,
  CareUnitType.PICU,
];

/** Baseline catalog; platform admins can add or edit entries (FR-CU-05). */
const facilities = [
  {
    code: 'VENTILATOR',
    name: 'Mechanical ventilator',
    category: 'Life support',
    applicableUnitTypes: ALL_UNIT_TYPES,
  },
  {
    code: 'CENTRAL_OXYGEN',
    name: 'Central oxygen supply',
    category: 'Life support',
    applicableUnitTypes: ALL_UNIT_TYPES,
  },
  {
    code: 'CARDIAC_MONITOR',
    name: 'Cardiac monitor',
    category: 'Monitoring',
    applicableUnitTypes: ALL_UNIT_TYPES,
  },
  {
    code: 'INFUSION_PUMP',
    name: 'Infusion pump',
    category: 'Support',
    applicableUnitTypes: ALL_UNIT_TYPES,
  },
  {
    code: 'DEFIBRILLATOR',
    name: 'Defibrillator',
    category: 'Emergency',
    applicableUnitTypes: ALL_UNIT_TYPES,
  },
  {
    code: 'DIALYSIS_MACHINE',
    name: 'Dialysis machine',
    category: 'Life support',
    applicableUnitTypes: [CareUnitType.ICU, CareUnitType.CCU, CareUnitType.PICU],
  },
  {
    code: 'ISOLATION_ROOM',
    name: 'Isolation room',
    category: 'Infrastructure',
    applicableUnitTypes: ALL_UNIT_TYPES,
  },
  {
    code: 'NEBULIZER',
    name: 'Nebulizer',
    category: 'Support',
    applicableUnitTypes: ALL_UNIT_TYPES,
  },
];

/** Defaults from SRS section 5.4. Admin can change them later (FR-AD-06). */
const systemConfigs = [
  { key: 'reservation.hold_minutes', value: 15, description: 'Hold duration awaiting hospital decision' },
  { key: 'reservation.confirmation_window_minutes', value: 60, description: 'Hold extension after acceptance' },
  { key: 'reservation.max_active_per_user', value: 3, description: 'Active requests allowed per user' },
  { key: 'reservation.expiry_scan_minutes', value: 1, description: 'How often expired holds should be scanned' },
  { key: 'hospital.response_window_critical_minutes', value: 10, description: 'Response window for critical requests' },
  { key: 'hospital.response_window_default_minutes', value: 30, description: 'Response window for other requests' },
  { key: 'availability.stale_threshold_hours', value: 6, description: 'Flag availability as possibly outdated' },
  { key: 'availability.limited_threshold_percent', value: 20, description: 'Bed ratio that suggests LIMITED status' },
  { key: 'search.page_size', value: 20, description: 'Default search result page size' },
  {
    key: 'reservation.priority_weights',
    value: {
      verifiedDoctor: 40,
      urgency: { critical: 50, urgent: 25, stable: 0 },
      waitingPerFiveMinutes: 1,
      waitingCap: 10,
    },
    description: 'Priority scoring weights (SRS 5.2)',
  },
];

/** Default platform administrator, recreated by every migrate + seed (TASK-014). */
const platformAdmin = {
  fullName: process.env.PLATFORM_ADMIN_NAME ?? 'Sumon Paul',
  phone: process.env.PLATFORM_ADMIN_PHONE ?? '+8801670738815',
  email: process.env.PLATFORM_ADMIN_EMAIL ?? 'esssumon@gmail.com',
  password: process.env.PLATFORM_ADMIN_PASSWORD ?? '123456',
};

async function main(): Promise<void> {
  for (const config of systemConfigs) {
    await prisma.systemConfig.upsert({
      where: { key: config.key },
      update: { value: config.value, description: config.description },
      create: config,
    });
  }
  for (const facility of facilities) {
    await prisma.facility.upsert({
      where: { code: facility.code },
      update: {
        name: facility.name,
        category: facility.category,
        applicableUnitTypes: facility.applicableUnitTypes,
      },
      create: facility,
    });
  }

  const admin = await prisma.user.upsert({
    where: { phone: platformAdmin.phone },
    update: {
      role: UserRole.PLATFORM_ADMIN,
      fullName: platformAdmin.fullName,
      email: platformAdmin.email,
      phoneVerifiedAt: new Date(),
      isActive: true,
    },
    create: {
      role: UserRole.PLATFORM_ADMIN,
      fullName: platformAdmin.fullName,
      phone: platformAdmin.phone,
      email: platformAdmin.email,
      passwordHash: await bcrypt.hash(platformAdmin.password, 12),
      phoneVerifiedAt: new Date(),
      preferredLocale: 'en',
    },
  });

  console.log(
    `Seeded ${systemConfigs.length} system config entries and ${facilities.length} facilities.`,
  );
  console.log(`Platform admin ready: ${admin.phone}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
