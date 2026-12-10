import { StatusPeminjaman } from '../constants/status.js';

// "Overdue" diturunkan, tidak disimpan: peminjaman DISETUJUI yang melewati tanggal kembali.
export function isOverdue(
  status: StatusPeminjaman,
  tanggalKembali: Date | string,
  now: Date = new Date(),
): boolean {
  return (
    status === StatusPeminjaman.DISETUJUI &&
    new Date(tanggalKembali).getTime() < now.getTime()
  );
}