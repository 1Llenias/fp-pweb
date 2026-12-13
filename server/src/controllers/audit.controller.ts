import type { Request, Response } from 'express';
import { AUDIT_SORTABLE, listAuditLogs } from '../services/audit.service.js';
import { parseListQuery } from '../utils/listQuery.js';
import { sendSuccess } from '../utils/response.js';

function teks(nilai: unknown): string | undefined {
  return typeof nilai === 'string' && nilai.trim() !== '' ? nilai.trim() : undefined;
}

export async function listAuditLogsHandler(req: Request, res: Response) {
  const query = parseListQuery(req.query, {
    sortable: AUDIT_SORTABLE,
    defaultSort: 'createdAt',
    defaultOrder: 'desc',
  });
  const data = await listAuditLogs({
    ...query,
    entitas: teks(req.query.entitas),
    aksi: teks(req.query.aksi),
  });
  return sendSuccess(res, data);
}
