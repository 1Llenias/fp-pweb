export interface TrustRingkasan {
  userId: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  skor: number;
  rincian: TrustRincian;
}

export interface TrustRincian {
  skor: number;
  totalDisetujui: number;
  totalDikembalikan: number;
  tepatWaktu: number;
  terlambat: number;
  totalHariTerlambat: number;
  ditolak: number;
  sedangDipinjam: number;
  sedangTerlambat: number;
}

export interface AutoApproveDecision {
  allowed: boolean;
  skor: number;
  rincian: TrustRincian;
  alasan: string[];
}

export interface AutoApproveRequest {
  userId: string;
  items: Array<{ alatId: string; jumlah: number }>;
}

// Peminjaman DISETUJUI yang melewati tanggal kembali.
export interface OverdueItem {
  peminjamanId: string;
  kodeVerifikasi: string;
  userId: string;
  namaPeminjam: string;
  email: string;
  tanggalKembali: string;
  hariTerlambat: number;
  keperluan: string | null;
  item: Array<{ nama: string; jumlah: number }>;
}

export interface ReminderHasil {
  dijalankanPada: string;
  jumlahTerlambat: number;
  terkirim: boolean;
  target: 'discord' | 'log';
  pesan?: string;
}
