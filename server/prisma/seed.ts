import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/password.js';
import { alatSeed, hitungStok } from './seed-data/alat.js';
import { kategoriSeed } from './seed-data/kategori.js';
import { kitSeed } from './seed-data/kit.js';
import { peminjamanSeed } from './seed-data/peminjaman.js';
import { usersSeed } from './seed-data/users.js';

const prisma = new PrismaClient();

const idAlat = (key: string) => `seed_alat_${key}`;
const idPeminjaman = (key: string) => `seed_${key}`;

function wajib<T>(map: Map<string, T>, key: string, asal: string): T {
  const nilai = map.get(key);
  if (nilai === undefined) {
    throw new Error(`Seed tidak konsisten: "${key}" (dirujuk dari ${asal}) tidak ditemukan.`);
  }
  return nilai;
}

function hariKe(selisih: number): Date {
  const tanggal = new Date();
  tanggal.setHours(8, 0, 0, 0);
  tanggal.setDate(tanggal.getDate() + selisih);
  return tanggal;
}

async function seedUsers() {
  const idByEmail = new Map<string, string>();
  for (const u of usersSeed) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        name: u.name,
        email: u.email,
        password: await hashPassword(u.password),
        role: u.role,
        trustScore: u.trustScore,
      },
    });
    idByEmail.set(u.email, user.id);
  }
  return idByEmail;
}

async function seedKategori() {
  const idByKey = new Map<string, string>();
  for (const k of kategoriSeed) {
    const kategori = await prisma.kategori.upsert({
      where: { nama: k.nama },
      update: {},
      create: { nama: k.nama, deskripsi: k.deskripsi },
    });
    idByKey.set(k.key, kategori.id);
  }
  return idByKey;
}

async function seedAlat(kategoriIds: Map<string, string>) {
  for (const a of alatSeed) {
    const stok = hitungStok(a);
    await prisma.alat.upsert({
      where: { id: idAlat(a.key) },
      update: {},
      create: {
        id: idAlat(a.key),
        nama: a.nama,
        deskripsi: a.deskripsi,
        kategoriId: wajib(kategoriIds, a.kategori, `alat "${a.key}"`),
        stokTotal: stok.stokTotal,
        stokTersedia: stok.stokTersedia,
        lacakUnit: stok.lacakUnit,
        lokasi: a.lokasi,
        voltage: a.voltage ?? null,
        hargaGanti: a.hargaGanti,
        bolehAutoApprove: a.bolehAutoApprove ?? false,
        starterCodeArduino: a.starterCodeArduino ?? null,
        starterCodePlatformio: a.starterCodePlatformio ?? null,
      },
    });

    for (const u of a.units ?? []) {
      await prisma.unitAlat.upsert({
        where: { kode: u.kode },
        update: {},
        create: {
          kode: u.kode,
          alatId: idAlat(a.key),
          status: u.status ?? 'READY',
          catatanKondisi: u.catatanKondisi ?? null,
        },
      });
    }
  }
}

async function seedKit() {
  const alatKeys = new Set(alatSeed.map((a) => a.key));
  for (const k of kitSeed) {
    const kit = await prisma.kit.upsert({
      where: { nama: k.nama },
      update: {},
      create: { nama: k.nama, deskripsi: k.deskripsi },
    });
    for (const item of k.items) {
      if (!alatKeys.has(item.alat)) {
        throw new Error(`Seed tidak konsisten: alat "${item.alat}" (kit "${k.key}") tidak ada.`);
      }
      await prisma.kitItem.upsert({
        where: { kitId_alatId: { kitId: kit.id, alatId: idAlat(item.alat) } },
        update: {},
        create: { kitId: kit.id, alatId: idAlat(item.alat), jumlah: item.jumlah },
      });
    }
  }
}

async function seedPeminjaman(userIds: Map<string, string>) {
  const adminEmail = usersSeed.find((u) => u.role === 'ADMIN')?.email ?? '';
  const adminId = wajib(userIds, adminEmail, 'admin');

  for (const p of peminjamanSeed) {
    const ditolak = p.status === 'DITOLAK';
    await prisma.peminjaman.upsert({
      where: { id: idPeminjaman(p.key) },
      update: {},
      create: {
        id: idPeminjaman(p.key),
        userId: wajib(userIds, p.userEmail, `peminjaman "${p.key}"`),
        status: p.status,
        tanggalPinjam: hariKe(p.mulaiHari),
        tanggalKembali: hariKe(p.mulaiHari + p.durasiHari),
        keperluan: p.keperluan,
        alasanTolak: p.alasanTolak ?? null,
        diprosesOlehId: ditolak ? adminId : null,
        diprosesPada: ditolak ? new Date() : null,
        detail: {
          create: p.items.map((item) => ({
            alatId: idAlat(item.alat),
            jumlah: item.jumlah,
          })),
        },
      },
    });
  }
}

async function main() {
  const userIds = await seedUsers();
  const kategoriIds = await seedKategori();
  await seedAlat(kategoriIds);
  await seedKit();
  await seedPeminjaman(userIds);

  const [user, kategori, alat, unit, kit, peminjaman] = await Promise.all([
    prisma.user.count(),
    prisma.kategori.count(),
    prisma.alat.count(),
    prisma.unitAlat.count(),
    prisma.kit.count(),
    prisma.peminjaman.count(),
  ]);
  console.log('Seed selesai.');
  console.table({ user, kategori, alat, unit, kit, peminjaman });
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });