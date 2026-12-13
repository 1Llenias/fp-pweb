import type { OverdueItem, ReminderHasil } from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { logAudit } from './audit.service.js';

const HARI_MS = 24 * 60 * 60 * 1000;

// Peminjaman DISETUJUI (belum dikembalikan) yang sudah melewati tanggal kembali.
export async function daftarTerlambat(sekarang = new Date()): Promise<OverdueItem[]> {
  const rows = await prisma.peminjaman.findMany({
    where: { status: 'DISETUJUI', tanggalKembali: { lt: sekarang } },
    include: {
      user: { select: { id: true, name: true, email: true } },
      detail: { include: { alat: { select: { nama: true } } } },
    },
    orderBy: { tanggalKembali: 'asc' },
  });

  return rows.map((row) => ({
    peminjamanId: row.id,
    kodeVerifikasi: row.kodeVerifikasi,
    userId: row.userId,
    namaPeminjam: row.user.name,
    email: row.user.email,
    tanggalKembali: row.tanggalKembali.toISOString(),
    hariTerlambat: Math.max(
      1,
      Math.ceil((sekarang.getTime() - row.tanggalKembali.getTime()) / HARI_MS),
    ),
    keperluan: row.keperluan,
    item: row.detail.map((detail) => ({
      nama: detail.alat.nama,
      jumlah: detail.jumlah,
    })),
  }));
}

function susunPesan(rows: OverdueItem[]): string {
  const baris = rows
    .slice(0, 10)
    .map(
      (row) =>
        `- ${row.namaPeminjam} (${row.email}) — ${row.peminjamanId} terlambat ${row.hariTerlambat} hari`,
    );
  const sisa = rows.length > 10 ? `\n... dan ${rows.length - 10} peminjaman lain.` : '';
  return [
    `**Pengingat Peminjaman Terlambat** (${rows.length} peminjaman)`,
    ...baris,
    sisa,
  ]
    .join('\n')
    .trim();
}

async function kirimDiscord(webhookUrl: string, pesan: string): Promise<void> {
  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: pesan.slice(0, 1900) }),
  });
  if (!response.ok) {
    throw new Error(`Discord webhook gagal (HTTP ${response.status})`);
  }
}

// Mengirim pengingat lewat Discord (jika DISCORD_WEBHOOK_URL diisi) atau menulis ke log.
// Dicatat di audit log sebagai aksi sistem (userId null).
export async function jalankanReminder(sekarang = new Date()): Promise<ReminderHasil> {
  const rows = await daftarTerlambat(sekarang);
  const dijalankanPada = sekarang.toISOString();

  if (rows.length === 0) {
    return {
      dijalankanPada,
      jumlahTerlambat: 0,
      terkirim: false,
      target: env.DISCORD_WEBHOOK_URL ? 'discord' : 'log',
      pesan: 'Tidak ada peminjaman terlambat.',
    };
  }

  const pesan = susunPesan(rows);
  let terkirim = false;
  let keterangan: string | undefined;

  if (env.DISCORD_WEBHOOK_URL) {
    try {
      await kirimDiscord(env.DISCORD_WEBHOOK_URL, pesan);
      terkirim = true;
      keterangan = 'Terkirim ke Discord webhook.';
    } catch (error) {
      keterangan = error instanceof Error ? error.message : 'Gagal mengirim webhook.';
    }
  } else {
    console.log(`[reminder] ${pesan}`);
    keterangan = 'DISCORD_WEBHOOK_URL kosong; pesan hanya ditulis ke log server.';
  }

  await logAudit(prisma, {
    aksi: 'REMINDER_OVERDUE_DIJALANKAN',
    entitas: 'Peminjaman',
    entitasId: `overdue-batch-${dijalankanPada}`,
    dataSesudah: {
      jumlahTerlambat: rows.length,
      terkirim,
      target: env.DISCORD_WEBHOOK_URL ? 'discord' : 'log',
    },
    alasan: keterangan ?? null,
  });

  return {
    dijalankanPada,
    jumlahTerlambat: rows.length,
    terkirim,
    target: env.DISCORD_WEBHOOK_URL ? 'discord' : 'log',
    pesan: keterangan,
  };
}
