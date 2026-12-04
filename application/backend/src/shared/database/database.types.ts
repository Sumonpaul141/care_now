import type { Prisma, PrismaClient } from '@prisma/client';

/** Accepts either the Prisma client or a transaction client. */
export type DbClient = PrismaClient | Prisma.TransactionClient;
