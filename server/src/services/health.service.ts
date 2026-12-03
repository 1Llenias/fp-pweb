import type { HealthStatus } from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';

export async function getHealthStatus(): Promise<HealthStatus> {
  const timestamp = new Date().toISOString();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      status: 'ok',
      database: 'connected',
      timestamp,
    };
  } catch {
    return {
      status: 'degraded',
      database: 'disconnected',
      timestamp,
    };
  }
}
