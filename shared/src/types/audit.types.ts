// Baris AuditLog yang dikirim ke klien. dataSebelum/dataSesudah tetap JSON bebas.
export interface AuditLogItem {
  id: string;
  userId: string | null;
  user?: { id: string; name: string } | null;
  aksi: string;
  entitas: string;
  entitasId: string;
  dataSebelum: unknown;
  dataSesudah: unknown;
  alasan: string | null;
  createdAt: string;
}
