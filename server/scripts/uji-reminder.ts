import { prisma } from '../src/lib/prisma.js';
import { setujuiPeminjaman } from '../src/services/peminjamanAdmin.service.js';

// Script uji fitur Automated Overdue Reminder.
// Tanggal pinjam/kembali di masa lalu TIDAK bisa lewat API (validasi menolak),
// jadi script ini membuat data langsung di database lalu menyetujuinya lewat
// service resmi (stok, unit, dan audit tetap konsisten).
//
// Pemakaian (dari folder server/):
//   npx tsx scripts/uji-reminder.ts buat        -> buat 1 peminjaman DISETUJUI yang sudah telat
//   npx tsx scripts/uji-reminder.ts bersihkan   -> hapus data uji + kembalikan stok & audit
//   npx tsx scripts/uji-reminder.ts lihat       -> tampilkan daftar peminjaman terlambat

const KEPERLUAN_UJI = 'UJI OVERDUE REMINDER (script)';
const HARI_MS = 24 * 60 * 60 * 1000;

async function buat() {
  const admin = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@iotlab.test' } });
  const user = await prisma.user.findUniqueOrThrow({ where: { email: 'mahasiswa1@iotlab.test' } });

  // Pilih alat bulk (bukan lacakUnit) yang stoknya masih ada agar alurnya sederhana.
  const alat = await prisma.alat.findFirstOrThrow({
    where: { lacakUnit: false, stokTersedia: { gte: 1 } },
    orderBy: { nama: 'asc' },
    select: { id: true, nama: true, stokTersedia: true },
  });

  const sekarang = Date.now();
  const dibuat = await prisma.peminjaman.create({
    data: {
      userId: user.id,
      status: 'DIAJUKAN',
      tanggalPinjam: new Date(sekarang - 10 * HARI_MS),
      tanggalKembali: new Date(sekarang - 5 * HARI_MS),
      keperluan: KEPERLUAN_UJI,
      detail: { create: [{ alatId: alat.id, jumlah: 1 }] },
    },
  });

  // Setujui lewat service resmi supaya stok berkurang, unit tersinkron, dan audit tercatat.
  await setujuiPeminjaman(dibuat.id, admin.id);

  console.log('Peminjaman uji dibuat dan DISETUJUI:');
  console.log('  id            :', dibuat.id);
  console.log('  peminjam      :', user.name, `(${user.email})`);
  console.log('  alat          :', alat.nama, 'x1');
  console.log('  tanggalKembali:', dibuat.tanggalKembali.toISOString(), '(5 hari lalu)');
  console.log('  stok', alat.nama, 'sekarang:', (await prisma.alat.findUniqueOrThrow({ where: { id: alat.id } })).stokTersedia);
  console.log('\nSekarang buka /admin/reminder lalu klik "Jalankan Sekarang".');
}

async function bersihkan() {
  const rows = await prisma.peminjaman.findMany({
    where: { keperluan: KEPERLUAN_UJI },
    include: { detail: true },
  });

  if (rows.length === 0) {
    console.log('Tidak ada data uji yang perlu dihapus.');
    return;
  }

  await prisma.$transaction(async (tx) => {
    for (const p of rows) {
      for (const d of p.detail) {
        await tx.alat.update({
          where: { id: d.alatId },
          data: { stokTersedia: { increment: d.jumlah } },
        });
      }
      await tx.auditLog.deleteMany({
        where: {
          OR: [
            { entitasId: p.id },
            { aksi: 'REMINDER_OVERDUE_DIJALANKAN' },
            { aksi: 'PEMINJAMAN_DISETUJUI', entitasId: p.id },
          ],
        },
      });
      await tx.peminjaman.delete({ where: { id: p.id } });
    }
  });

  console.log('Dibersihkan:', rows.length, 'peminjaman uji (+ audit terkait, stok dikembalikan).');
}

async function lihat() {
  const { daftarTerlambat } = await import('../src/services/reminder.service.js');
  const rows = await daftarTerlambat();
  if (rows.length === 0) {
    console.log('Tidak ada peminjaman terlambat.');
    return;
  }
  console.log('Peminjaman terlambat:', rows.length);
  for (const r of rows) {
    console.log(
      `- ${r.peminjamanId} | ${r.namaPeminjam} (${r.email}) | telat ${r.hariTerlambat} hari | ${r.item
        .map((i) => `${i.nama} x${i.jumlah}`)
        .join(', ')}`,
    );
  }
}

const mode = process.argv[2] ?? 'buat';
try {
  if (mode === 'buat') await buat();
  else if (mode === 'bersihkan') await bersihkan();
  else if (mode === 'lihat') await lihat();
  else console.log('Mode tidak dikenal. Pakai: buat | bersihkan | lihat');
} finally {
  await prisma.$disconnect();
}
