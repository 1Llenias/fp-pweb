import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // TODO: Isi data awal (seed) untuk kategori, data master, dan contoh transaksi
  // setelah tabel didefinisikan di prisma/schema.prisma.
  console.log('Seed script ready. Define models in schema.prisma before seeding.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
