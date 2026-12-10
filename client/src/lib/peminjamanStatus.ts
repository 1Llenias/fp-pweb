import type { StatusTone } from '@/types/common.types';
import { isPastDate } from '@/lib/format';
import type {
  PeminjamanAction,
  PeminjamanDisplayStatus,
  PeminjamanStatus,
} from '@/types/peminjaman.types';

export const PEMINJAMAN_STATUS_LABEL: Record<PeminjamanStatus, string> = {
  DIAJUKAN: 'Diajukan',
  DISETUJUI: 'Disetujui',
  DIKEMBALIKAN: 'Dikembalikan',
  DITOLAK: 'Ditolak',
  DIBATALKAN: 'Dibatalkan',
};

export const PEMINJAMAN_STATUS_TONE: Record<PeminjamanStatus, StatusTone> = {
  DIAJUKAN: 'warning',
  DISETUJUI: 'success',
  DIKEMBALIKAN: 'neutral',
  DITOLAK: 'danger',
  DIBATALKAN: 'neutral',
};

export const PEMINJAMAN_STATUS_OPTIONS: Array<{ value: PeminjamanStatus; label: string }> = (
  Object.keys(PEMINJAMAN_STATUS_LABEL) as PeminjamanStatus[]
).map((value) => ({ value, label: PEMINJAMAN_STATUS_LABEL[value] }));

export const PEMINJAMAN_ACTION_LABEL: Record<PeminjamanAction, string> = {
  approve: 'Setujui',
  reject: 'Tolak',
  return: 'Catat Pengembalian',
};

/** Transisi yang sah, harus identik dengan docs/state-machine.md */
export const PEMINJAMAN_TRANSITIONS: Record<
  PeminjamanAction,
  { from: PeminjamanStatus; to: PeminjamanStatus }
> = {
  approve: { from: 'DIAJUKAN', to: 'DISETUJUI' },
  reject: { from: 'DIAJUKAN', to: 'DITOLAK' },
  return: { from: 'DISETUJUI', to: 'DIKEMBALIKAN' },
};

export function canPerform(status: PeminjamanStatus, action: PeminjamanAction): boolean {
  return PEMINJAMAN_TRANSITIONS[action].from === status;
}

export function getAllowedActions(status: PeminjamanStatus): PeminjamanAction[] {
  return (Object.keys(PEMINJAMAN_TRANSITIONS) as PeminjamanAction[]).filter((action) =>
    canPerform(status, action),
  );
}

/**
 * Status DISETUJUI yang lewat tenggat ditampilkan sebagai "Terlambat".
 * Nilai ini turunan, tidak pernah disimpan di database.
 */
export function getDisplayStatus(
  status: PeminjamanStatus,
  tanggalKembaliRencana: string,
): PeminjamanDisplayStatus {
  if (status === 'DISETUJUI' && isPastDate(tanggalKembaliRencana)) {
    return { label: 'Terlambat', tone: 'danger' };
  }
  return { label: PEMINJAMAN_STATUS_LABEL[status], tone: PEMINJAMAN_STATUS_TONE[status] };
}
