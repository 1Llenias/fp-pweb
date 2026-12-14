import type { AutoApproveDecision, TrustRingkasan, TrustRincian } from '@fp-pweb/shared';
import { Prisma } from '@prisma/client';
import type { PrismaClient } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { ERR } from '../utils/errors.js';

export type TrustTransactionClient = Prisma.TransactionClient | PrismaClient;

const HARI_MS = 24 * 60 * 60 * 1000;

// Aturan sederhana berbasis riwayat pengembalian (mudah dijelaskan saat demo).
// Skor dasar 100 agar konsisten dengan data seed: user tanpa pelanggaran = 100,
// satu pengajuan ditolak = 60 (sesuai seed mahasiswa2).
export const ATURAN_TRUST = {
  skorAwal: 100,
  bonusTepatWaktu: 5,
  penaltiTerlambat: 15, // per peminjaman yang terlambat
  penaltiPerHariTerlambat: 3,
  penaltiDitolak: 40, // pengajuan ditolak admin (indikasi pengajuan tidak valid)
  skorMaksimal: 100,
  skorMinimal: 0,
  ambangAutoApprove: 80,
  maksimalItemAutoApprove: 3,
} as const;

interface RiwayatRow {
  status: string;
  tanggalKembali: Date;
  dikembalikanPada: Date | null;
}

function selisihHari(lebih: Date, kurang: Date): number {
  return Math.max(0, Math.ceil((lebih.getTime() - kurang.getTime()) / HARI_MS));
}

// Menghitung skor dari SELURUH riwayat user (bukan sampel halaman).
export function hitungDariRiwayat(rows: RiwayatRow[], sekarang = new Date()): TrustRincian {
  let totalDisetujui = 0;
  let totalDikembalikan = 0;
  let tepatWaktu = 0;
  let terlambat = 0;
  let totalHariTerlambat = 0;
  let ditolak = 0;
  let sedangDipinjam = 0;
  let sedangTerlambat = 0;

  for (const row of rows) {
    if (row.status === 'DITOLAK') {
      ditolak += 1;
      continue;
    }
    if (row.status === 'DISETUJUI' || row.status === 'DIKEMBALIKAN') {
      totalDisetujui += 1;
    }
    if (row.status === 'DIKEMBALIKAN' && row.dikembalikanPada) {
      totalDikembalikan += 1;
      const hariTerlambat = selisihHari(row.dikembalikanPada, row.tanggalKembali);
      if (hariTerlambat > 0) {
        terlambat += 1;
        totalHariTerlambat += hariTerlambat;
      } else {
        tepatWaktu += 1;
      }
    }
    if (row.status === 'DISETUJUI') {
      sedangDipinjam += 1;
      if (row.tanggalKembali < sekarang) sedangTerlambat += 1;
    }
  }

  const skorMentah =
    ATURAN_TRUST.skorAwal +
    tepatWaktu * ATURAN_TRUST.bonusTepatWaktu -
    terlambat * ATURAN_TRUST.penaltiTerlambat -
    totalHariTerlambat * ATURAN_TRUST.penaltiPerHariTerlambat -
    ditolak * ATURAN_TRUST.penaltiDitolak;

  return {
    skor: Math.min(ATURAN_TRUST.skorMaksimal, Math.max(ATURAN_TRUST.skorMinimal, skorMentah)),
    totalDisetujui,
    totalDikembalikan,
    tepatWaktu,
    terlambat,
    totalHariTerlambat,
    ditolak,
    sedangDipinjam,
    sedangTerlambat,
  };
}

async function ambilRiwayat(tx: TrustTransactionClient, userId: string): Promise<RiwayatRow[]> {
  return tx.peminjaman.findMany({
    where: { userId },
    select: { status: true, tanggalKembali: true, dikembalikanPada: true },
  });
}

export async function rincianTrust(
  tx: TrustTransactionClient,
  userId: string,
): Promise<TrustRincian> {
  return hitungDariRiwayat(await ambilRiwayat(tx, userId));
}

// Dipanggil C setelah pengembalian (di dalam transaksi yang sama) agar skor ikut rollback.
export async function recomputeTrustScore(
  tx: TrustTransactionClient,
  userId: string,
): Promise<TrustRincian> {
  const rincian = await rincianTrust(tx, userId);
  await tx.user.update({ where: { id: userId }, data: { trustScore: rincian.skor } });
  return rincian;
}

export interface AutoApproveInput {
  userId: string;
  items: Array<{ alatId: string; jumlah: number }>;
}

// Keputusan auto-approve: skor cukup, tidak sedang terlambat, semua item murah
// (bolehAutoApprove), jumlah kecil, dan stok tersedia. Alasan kegagalan dikembalikan
// agar bisa ditampilkan di UI / log.
export async function evaluateAutoApprove(
  tx: TrustTransactionClient,
  input: AutoApproveInput,
): Promise<AutoApproveDecision> {
  const alasan: string[] = [];
  const user = await tx.user.findUnique({
    where: { id: input.userId },
    select: { id: true },
  });
  if (!user) {
    throw new AppError(404, ERR.tidakAda, 'Pengguna tidak ditemukan');
  }

  const rincian = await rincianTrust(tx, input.userId);

  if (rincian.skor < ATURAN_TRUST.ambangAutoApprove) {
    alasan.push(
      `Trust score ${rincian.skor} di bawah ambang ${ATURAN_TRUST.ambangAutoApprove}`,
    );
  }
  if (rincian.sedangTerlambat > 0) {
    alasan.push(`Masih ada ${rincian.sedangTerlambat} peminjaman terlambat`);
  }

  const totalJumlah = input.items.reduce((total, item) => total + item.jumlah, 0);
  if (totalJumlah === 0) {
    alasan.push('Tidak ada item yang diajukan');
  }
  if (totalJumlah > ATURAN_TRUST.maksimalItemAutoApprove) {
    alasan.push(
      `Total ${totalJumlah} item melebihi batas ${ATURAN_TRUST.maksimalItemAutoApprove} untuk auto-approve`,
    );
  }

  if (input.items.length > 0) {
    const alat = await tx.alat.findMany({
      where: { id: { in: input.items.map((item) => item.alatId) } },
      select: { id: true, nama: true, bolehAutoApprove: true, stokTersedia: true },
    });
    const byId = new Map(alat.map((row) => [row.id, row]));

    for (const item of input.items) {
      const row = byId.get(item.alatId);
      if (!row) {
        alasan.push(`Alat ${item.alatId} tidak ditemukan`);
        continue;
      }
      if (!row.bolehAutoApprove) {
        alasan.push(`Alat "${row.nama}" tidak diizinkan auto-approve`);
      }
      if (row.stokTersedia < item.jumlah) {
        alasan.push(`Stok "${row.nama}" tidak cukup (tersedia ${row.stokTersedia})`);
      }
    }
  }

  return {
    allowed: alasan.length === 0,
    skor: rincian.skor,
    rincian,
    alasan: alasan.length === 0 ? ['Semua syarat auto-approve terpenuhi'] : alasan,
  };
}

// Daftar seluruh user + skor untuk halaman admin.
export async function listTrustUsers(): Promise<TrustRingkasan[]> {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, trustScore: true },
    orderBy: { name: 'asc' },
  });

  const hasil: TrustRingkasan[] = [];
  for (const user of users) {
    const rincian = await rincianTrust(prisma, user.id);
    hasil.push({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role as TrustRingkasan['role'],
      // Skor yang ditampilkan = hasil hitung dari riwayat (sumber kebenaran).
      skor: rincian.skor,
      rincian,
    });
  }
  return hasil;
}
