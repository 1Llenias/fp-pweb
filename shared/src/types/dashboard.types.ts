import type { StatusPeminjaman, StatusUnit } from '../constants/status.js';

export interface DashboardKategoriCount {
  kategoriId: string;
  nama: string;
  jumlahAlat: number;
}

// Ringkasan dashboard admin. Angka dihitung backend dari SELURUH data (groupBy/count),
// bukan hanya halaman yang tampil. Semua status selalu muncul (0 jika kosong).
export interface DashboardRingkasan {
  totalPeminjaman: number;
  totalAlat: number;
  totalKategori: number;
  peminjamanPerStatus: Record<StatusPeminjaman, number>;
  unitPerStatus: Record<StatusUnit, number>;
  alatPerKategori: DashboardKategoriCount[];
  generatedAt: string;
}
