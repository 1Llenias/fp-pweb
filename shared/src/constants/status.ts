export const StatusPeminjaman = {
  DIAJUKAN: 'DIAJUKAN',
  DISETUJUI: 'DISETUJUI',
  DITOLAK: 'DITOLAK',
  DIKEMBALIKAN: 'DIKEMBALIKAN',
} as const;
export type StatusPeminjaman = (typeof StatusPeminjaman)[keyof typeof StatusPeminjaman];

export const StatusUnit = {
  READY: 'READY',
  DIPINJAM: 'DIPINJAM',
  MAINTENANCE: 'MAINTENANCE',
  RUSAK: 'RUSAK',
} as const;
export type StatusUnit = (typeof StatusUnit)[keyof typeof StatusUnit];

export const STATUS_PEMINJAMAN_LABEL: Record<StatusPeminjaman, string> = {
  DIAJUKAN: 'Diajukan',
  DISETUJUI: 'Disetujui',
  DITOLAK: 'Ditolak',
  DIKEMBALIKAN: 'Dikembalikan',
};

export const STATUS_UNIT_LABEL: Record<StatusUnit, string> = {
  READY: 'Ready',
  DIPINJAM: 'Dipinjam',
  MAINTENANCE: 'Maintenance',
  RUSAK: 'Rusak',
};