import { Prisma } from '@prisma/client';
import type { PrismaClient } from '@prisma/client';
import type { AuditLogItem, PaginatedResponse } from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { ERR } from '../utils/errors.js';
import { buildPaginated, type ParsedListQuery } from '../utils/listQuery.js';

// Bisa dipakai di dalam prisma.$transaction (TransactionClient) maupun di luar (PrismaClient).
export type AuditTransactionClient = Prisma.TransactionClient | PrismaClient;

export interface LogAuditInput {
  // null/undefined = aksi sistem (cron, auto-approve, dsb) tanpa user.
  userId?: string | null;
  aksi: string;
  entitas: string;
  entitasId: string;
  dataSebelum?: Prisma.InputJsonValue | null;
  dataSesudah?: Prisma.InputJsonValue | null;
  alasan?: string | null;
}

function requireText(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(400, 'AUDIT_INVALID_INPUT', `Field audit "${field}" wajib diisi`);
  }
  return value.trim();
}

function optionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

// undefined/null -> SQL NULL (Prisma.DbNull) agar kolom Json? kosong, bukan JSON null.
function jsonOrNull(value: Prisma.InputJsonValue | null | undefined): Prisma.InputJsonValue | typeof Prisma.DbNull {
  return value === undefined || value === null ? Prisma.DbNull : value;
}

// Ditulis di dalam prisma.$transaction milik modul pemanggil, sehingga ikut rollback.
export async function logAudit(tx: AuditTransactionClient, input: LogAuditInput) {
  const aksi = requireText(input?.aksi, 'aksi');
  const entitas = requireText(input?.entitas, 'entitas');
  const entitasId = requireText(input?.entitasId, 'entitasId');
  const userId = optionalText(input.userId);

  return tx.auditLog.create({
    data: {
      userId,
      aksi,
      entitas,
      entitasId,
      dataSebelum: jsonOrNull(input.dataSebelum),
      dataSesudah: jsonOrNull(input.dataSesudah),
      alasan: optionalText(input.alasan),
    },
  });
}

// ---------------------------------------------------------------------
// Daftar log (halaman admin: search, filter, pagination)
// ---------------------------------------------------------------------

export const AUDIT_SORTABLE = ['createdAt', 'aksi', 'entitas'] as const;
export type AuditSortField = (typeof AUDIT_SORTABLE)[number];

export interface AuditListQuery extends ParsedListQuery<AuditSortField> {
  entitas?: string;
  aksi?: string;
}

interface AuditRow {
  id: string;
  userId: string | null;
  aksi: string;
  entitas: string;
  entitasId: string;
  dataSebelum: Prisma.JsonValue;
  dataSesudah: Prisma.JsonValue;
  alasan: string | null;
  createdAt: Date;
  user: { id: string; name: string } | null;
}

function toAuditItem(row: AuditRow): AuditLogItem {
  return {
    id: row.id,
    userId: row.userId,
    user: row.user,
    aksi: row.aksi,
    entitas: row.entitas,
    entitasId: row.entitasId,
    dataSebelum: row.dataSebelum,
    dataSesudah: row.dataSesudah,
    alasan: row.alasan,
    createdAt: row.createdAt.toISOString(),
  };
}

function buildAuditOrderBy(
  sortBy: AuditSortField,
  sortOrder: 'asc' | 'desc',
): Prisma.AuditLogOrderByWithRelationInput[] {
  const utama: Prisma.AuditLogOrderByWithRelationInput =
    sortBy === 'aksi'
      ? { aksi: sortOrder }
      : sortBy === 'entitas'
        ? { entitas: sortOrder }
        : { createdAt: sortOrder };
  return [utama, { id: 'asc' }];
}

export async function listAuditLogs(
  query: AuditListQuery,
): Promise<PaginatedResponse<AuditLogItem>> {
  const where: Prisma.AuditLogWhereInput = {
    ...(query.entitas ? { entitas: query.entitas } : {}),
    ...(query.aksi ? { aksi: { contains: query.aksi, mode: 'insensitive' } } : {}),
    ...(query.search
      ? {
          OR: [
            { aksi: { contains: query.search, mode: 'insensitive' } },
            { entitas: { contains: query.search, mode: 'insensitive' } },
            { entitasId: { contains: query.search, mode: 'insensitive' } },
            { user: { name: { contains: query.search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where,
      orderBy: buildAuditOrderBy(query.sortBy, query.sortOrder),
      skip: query.skip,
      take: query.limit,
      include: { user: { select: { id: true, name: true } } },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return buildPaginated(rows.map(toAuditItem), total, query.page, query.limit);
}
