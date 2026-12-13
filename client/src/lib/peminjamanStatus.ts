import {
  STATUS_PEMINJAMAN_LABEL,
  isOverdue,
  type StatusPeminjaman,
} from '@fp-pweb/shared';
import type { StatusTone } from '@/types/common.types';
import type { PeminjamanAction, PeminjamanDisplayStatus } from '@/types/peminjaman.types';

export const PEMINJAMAN_STATUS_TONE: Record<StatusPeminjaman, StatusTone> = {
  DIAJUKAN: 'warning',
  DISETUJUI: 'success',
  DIKEMBALIKAN: 'neutral',
  DITOLAK: 'danger',
};

export const PEMINJAMAN_ACTION_LABEL: Record<PeminjamanAction, string> = {
  setujui: 'Setujui',
  tolak: 'Tolak',
  kembalikan: 'Catat Pengembalian',
};

export const PEMINJAMAN_TRANSITIONS: Record<
  PeminjamanAction,
  { from: StatusPeminjaman; to: StatusPeminjaman }
> = {
  setujui: { from: 'DIAJUKAN', to: 'DISETUJUI' },
  tolak: { from: 'DIAJUKAN', to: 'DITOLAK' },
  kembalikan: { from: 'DISETUJUI', to: 'DIKEMBALIKAN' },
};

export function canPerform(status: StatusPeminjaman, action: PeminjamanAction): boolean {
  return PEMINJAMAN_TRANSITIONS[action].from === status;
}

export function getAllowedActions(status: StatusPeminjaman): PeminjamanAction[] {
  return (Object.keys(PEMINJAMAN_TRANSITIONS) as PeminjamanAction[]).filter((action) =>
    canPerform(status, action),
  );
}

export function getTransitionAction(
  from: StatusPeminjaman,
  to: StatusPeminjaman,
): PeminjamanAction | null {
  if (from === to) return null;
  const entry = (
    Object.entries(PEMINJAMAN_TRANSITIONS) as Array<
      [PeminjamanAction, { from: StatusPeminjaman; to: StatusPeminjaman }]
    >
  ).find(([, rule]) => rule.from === from && rule.to === to);
  return entry ? entry[0] : null;
}

export interface KanbanColumnConfig {
  status: StatusPeminjaman;
  title: string;
  description: string;
  tone: StatusTone;
}

export const KANBAN_COLUMNS: readonly KanbanColumnConfig[] = [
  {
    status: 'DIAJUKAN',
    title: 'Diajukan',
    description: 'Menunggu persetujuan admin',
    tone: 'warning',
  },
  {
    status: 'DISETUJUI',
    title: 'Disetujui',
    description: 'Alat sedang dipinjam',
    tone: 'success',
  },
  {
    status: 'DIKEMBALIKAN',
    title: 'Dikembalikan',
    description: 'Stok sudah dikembalikan',
    tone: 'neutral',
  },
  {
    status: 'DITOLAK',
    title: 'Ditolak',
    description: 'Pengajuan tidak disetujui',
    tone: 'danger',
  },
];

export function formatKodePeminjaman(peminjaman: Pick<{ id: string; createdAt: string }, 'id' | 'createdAt'>): string {
  const date = new Date(peminjaman.createdAt);
  const tanggal = Number.isNaN(date.getTime())
    ? '00000000'
    : [
        date.getUTCFullYear(),
        String(date.getUTCMonth() + 1).padStart(2, '0'),
        String(date.getUTCDate()).padStart(2, '0'),
      ].join('');
  return `PJM-${tanggal}-${peminjaman.id.slice(-4).toUpperCase()}`;
}

export function getDisplayStatus(
  status: StatusPeminjaman,
  tanggalKembali: string,
): PeminjamanDisplayStatus {
  if (isOverdue(status, tanggalKembali)) {
    return { label: 'Terlambat', tone: 'danger' };
  }
  return { label: STATUS_PEMINJAMAN_LABEL[status], tone: PEMINJAMAN_STATUS_TONE[status] };
}
