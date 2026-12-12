import { prisma } from '../src/lib/prisma.js';
import {
  cariKekuranganStok,
  kurangiStok,
  tambahStok,
  ubahStokTotal,
  type DbClient,
} from '../src/services/stok.service.js';
import { AppError } from '../src/utils/AppError.js';

const ESP32 = 'seed_alat_esp32';
const MQ2 = 'seed_alat_mq2';

class Batalkan extends Error {}

// Jalankan `fn` di dalam transaksi, lalu SELALU rollback.
async function dryRun<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
  let hasil: T | undefined;
  try {
    await prisma.$transaction(
      async (tx) => {
        hasil = await fn(tx);
        throw new Batalkan();
      },
      { timeout: 30000 },
    );
  } catch (error) {
    if (!(error instanceof Batalkan)) throw error;
  }
  return hasil as T;
}

async function tangkap(fn: () => Promise<unknown>): Promise<AppError | null> {
  try {
    await fn();
    return null;
  } catch (error) {
    if (error instanceof AppError) return error;
    throw error;
  }
}

async function stok(id: string): Promise<number> {
  const alat = await prisma.alat.findUniqueOrThrow({ where: { id }, select: { stokTersedia: true } });
  return alat.stokTersedia;
}

let gagal = 0;
function lapor(lulus: boolean, nama: string, detail = '') {
  if (!lulus) gagal++;
  console.log(`${lulus ? 'LULUS ' : 'GAGAL '} ${nama}${detail ? ` -> ${detail}` : ''}`);
}

async function main() {
  const esp0 = await stok(ESP32);
  const mq0 = await stok(MQ2);
  console.log(`Stok awal: ESP32 tersedia ${esp0}, MQ-2 tersedia ${mq0}\n`);

  // 1. Pengurangan berhasil
  const ok = await dryRun((tx) => kurangiStok(tx, ESP32, 2));
  lapor(ok.sebelum === esp0 && ok.sesudah === esp0 - 2, 'Kurangi stok berhasil', `${ok.sebelum} -> ${ok.sesudah}`);

  // 2. Stok tidak cukup
  const err1 = await dryRun((tx) => tangkap(() => kurangiStok(tx, ESP32, esp0 + 1)));
  lapor(
    err1?.statusCode === 409 && err1.code === 'INSUFFICIENT_STOCK',
    'Stok tidak cukup ditolak',
    err1 ? `${err1.statusCode} ${err1.code}` : 'tidak ada error',
  );

  // 3. Rollback: item pertama berhasil, item kedua gagal, SEMUA harus dibatalkan
  let gagalTengah: unknown = null;
  try {
    await prisma.$transaction(
      async (tx) => {
        await kurangiStok(tx, MQ2, 1); // berhasil
        await kurangiStok(tx, ESP32, esp0 + 1); // gagal -> seluruh transaksi dibatalkan
      },
      { timeout: 30000 },
    );
  } catch (error) {
    gagalTengah = error;
  }
  const mq1 = await stok(MQ2);
  const esp1 = await stok(ESP32);
  lapor(
    gagalTengah instanceof AppError && mq1 === mq0 && esp1 === esp0,
    'Rollback: stok item lain tidak berubah saat satu item gagal',
    `MQ-2 ${mq0} -> ${mq1}, ESP32 ${esp0} -> ${esp1}`,
  );

  // 4. Tambah stok tidak boleh melebihi stokTotal
  const err2 = await dryRun((tx) => tangkap(() => tambahStok(tx, ESP32, 99)));
  lapor(err2?.statusCode === 409, 'Tambah stok melebihi stokTotal ditolak', err2 ? `${err2.statusCode} ${err2.code}` : 'tidak ada error');

  // 5. Pengurangan lalu penambahan (simulasi persetujuan lalu pengembalian)
  const siklus = await dryRun(async (tx) => {
    await kurangiStok(tx, ESP32, 2);
    await tambahStok(tx, ESP32, 2);
    return getTersedia(tx);
  });
  lapor(siklus === esp0, 'Persetujuan lalu pengembalian: stok kembali ke semula', `${siklus}`);

  // 6. Ubah stokTotal tidak boleh di bawah jumlah yang tidak tersedia
  const err3 = await dryRun((tx) => tangkap(() => ubahStokTotal(tx, ESP32, 0)));
  lapor(err3?.statusCode === 409, 'Stok total di bawah jumlah tidak tersedia ditolak', err3 ? `${err3.statusCode} ${err3.code}` : 'tidak ada error');

  // 7. Cek kekurangan banyak item
  const kurang = await dryRun((tx) =>
    cariKekuranganStok(tx, [
      { alatId: ESP32, jumlah: esp0 + 1 },
      { alatId: MQ2, jumlah: 1 },
    ]),
  );
  lapor(kurang.length === 1 && kurang[0]?.alatId === ESP32, 'Cek kekurangan hanya melaporkan alat yang kurang', JSON.stringify(kurang));

  // 8. Data asli tidak berubah sama sekali
  lapor((await stok(ESP32)) === esp0 && (await stok(MQ2)) === mq0, 'Data asli tidak berubah setelah semua uji');

  console.log(gagal === 0 ? '\nSEMUA UJI LULUS' : `\n${gagal} UJI GAGAL`);
}

async function getTersedia(tx: DbClient): Promise<number> {
  const alat = await tx.alat.findUniqueOrThrow({ where: { id: ESP32 }, select: { stokTersedia: true } });
  return alat.stokTersedia;
}

main()
  .catch((error) => {
    console.error('Uji gagal dijalankan:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    if (gagal > 0) process.exitCode = 1;
  });