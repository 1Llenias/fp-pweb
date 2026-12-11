import type { Prisma, PrismaClient } from '@prisma/client';
import { AppError } from '../utils/AppError.js';

export type AuditTransactionClient = Prisma.TransactionClient | PrismaClient;

export interface LogAuditInput {
  userId: string;
  aksi: string;
  entitas: string;
  entitasId: string;
  dataSebelum?: unknown;
  dataSesudah?: unknown;
  alasan?: string | null;
}

function requireText(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(400, 'AUDIT_INVALID_INPUT', `Field audit "${field}" wajib diisi`);
  }
  return value.trim();
}

function serialize(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') return value;
  return (
    JSON.stringify(value, (_key, item) =>
      typeof item === 'bigint' ? item.toString() : item,
    ) ?? null
  );
}

export async function logAudit(tx: AuditTransactionClient, input: LogAuditInput) {
  const userId = requireText(input?.userId, 'userId');
  const aksi = requireText(input?.aksi, 'aksi');
  const entitas = requireText(input?.entitas, 'entitas');
  const entitasId = requireText(input?.entitasId, 'entitasId');
  const alasan =
    typeof input.alasan === 'string' && input.alasan.trim() ? input.alasan.trim() : null;

  return tx.auditLog.create({
    data: {
      userId,
      aksi,
      entitas,
      entitasId,
      dataSebelum: serialize(input.dataSebelum),
      dataSesudah: serialize(input.dataSesudah),
      alasan,
    },
  });
}
