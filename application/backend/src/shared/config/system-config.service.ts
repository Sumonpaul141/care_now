import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

/**
 * Reads platform-tunable values from `system_config`. Falls back to the SRS
 * default when a row is missing or not numeric, so a fresh database still works.
 */
@Injectable()
export class SystemConfigService {
  constructor(private readonly prisma: PrismaService) {}

  async getNumber(key: string, fallback: number): Promise<number> {
    const record = await this.prisma.systemConfig.findUnique({
      where: { key },
      select: { value: true },
    });
    const value = record?.value;
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  }

  async getJson<T>(key: string, fallback: T): Promise<T> {
    const record = await this.prisma.systemConfig.findUnique({
      where: { key },
      select: { value: true },
    });
    const value = record?.value;
    if (value && typeof value === 'object') return value as T;
    return fallback;
  }
}
