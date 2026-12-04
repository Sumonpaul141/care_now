import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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

async function main(): Promise<void> {
  for (const config of systemConfigs) {
    await prisma.systemConfig.upsert({
      where: { key: config.key },
      update: { value: config.value, description: config.description },
      create: config,
    });
  }
  console.log(`Seeded ${systemConfigs.length} system config entries.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
