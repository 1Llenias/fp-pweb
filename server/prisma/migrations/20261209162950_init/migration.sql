-- CreateEnum
CREATE TYPE "StatusPeminjaman" AS ENUM ('DIAJUKAN', 'DISETUJUI', 'DITOLAK', 'DIKEMBALIKAN');

-- CreateEnum
CREATE TYPE "StatusUnit" AS ENUM ('READY', 'DIPINJAM', 'MAINTENANCE', 'RUSAK');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'USER',
    "trustScore" INTEGER NOT NULL DEFAULT 100,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kategori" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "deskripsi" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Kategori_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alat" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "deskripsi" TEXT,
    "kategoriId" TEXT NOT NULL,
    "stokTotal" INTEGER NOT NULL DEFAULT 0,
    "stokTersedia" INTEGER NOT NULL DEFAULT 0,
    "lacakUnit" BOOLEAN NOT NULL DEFAULT false,
    "lokasi" TEXT,
    "voltage" DOUBLE PRECISION,
    "hargaGanti" INTEGER,
    "bolehAutoApprove" BOOLEAN NOT NULL DEFAULT false,
    "pinoutUrl" TEXT,
    "datasheetUrl" TEXT,
    "starterCodeArduino" TEXT,
    "starterCodePlatformio" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Alat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnitAlat" (
    "id" TEXT NOT NULL,
    "kode" TEXT NOT NULL,
    "alatId" TEXT NOT NULL,
    "status" "StatusUnit" NOT NULL DEFAULT 'READY',
    "catatanKondisi" TEXT,
    "peminjamTerakhirId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UnitAlat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kit" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "deskripsi" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Kit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitItem" (
    "kitId" TEXT NOT NULL,
    "alatId" TEXT NOT NULL,
    "jumlah" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "KitItem_pkey" PRIMARY KEY ("kitId","alatId")
);

-- CreateTable
CREATE TABLE "Peminjaman" (
    "id" TEXT NOT NULL,
    "kodeVerifikasi" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "StatusPeminjaman" NOT NULL DEFAULT 'DIAJUKAN',
    "tanggalPinjam" TIMESTAMP(3) NOT NULL,
    "tanggalKembali" TIMESTAMP(3) NOT NULL,
    "keperluan" TEXT,
    "alasanTolak" TEXT,
    "diprosesOlehId" TEXT,
    "diprosesPada" TIMESTAMP(3),
    "dikembalikanPada" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Peminjaman_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DetailPeminjaman" (
    "id" TEXT NOT NULL,
    "peminjamanId" TEXT NOT NULL,
    "alatId" TEXT NOT NULL,
    "jumlah" INTEGER NOT NULL,

    CONSTRAINT "DetailPeminjaman_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "aksi" TEXT NOT NULL,
    "entitas" TEXT NOT NULL,
    "entitasId" TEXT NOT NULL,
    "dataSebelum" JSONB,
    "dataSesudah" JSONB,
    "alasan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Kategori_nama_key" ON "Kategori"("nama");

-- CreateIndex
CREATE INDEX "Alat_kategoriId_idx" ON "Alat"("kategoriId");

-- CreateIndex
CREATE INDEX "Alat_nama_idx" ON "Alat"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "UnitAlat_kode_key" ON "UnitAlat"("kode");

-- CreateIndex
CREATE INDEX "UnitAlat_alatId_status_idx" ON "UnitAlat"("alatId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Kit_nama_key" ON "Kit"("nama");

-- CreateIndex
CREATE INDEX "KitItem_alatId_idx" ON "KitItem"("alatId");

-- CreateIndex
CREATE UNIQUE INDEX "Peminjaman_kodeVerifikasi_key" ON "Peminjaman"("kodeVerifikasi");

-- CreateIndex
CREATE INDEX "Peminjaman_userId_idx" ON "Peminjaman"("userId");

-- CreateIndex
CREATE INDEX "Peminjaman_status_idx" ON "Peminjaman"("status");

-- CreateIndex
CREATE INDEX "Peminjaman_tanggalPinjam_tanggalKembali_idx" ON "Peminjaman"("tanggalPinjam", "tanggalKembali");

-- CreateIndex
CREATE INDEX "DetailPeminjaman_alatId_idx" ON "DetailPeminjaman"("alatId");

-- CreateIndex
CREATE UNIQUE INDEX "DetailPeminjaman_peminjamanId_alatId_key" ON "DetailPeminjaman"("peminjamanId", "alatId");

-- CreateIndex
CREATE INDEX "AuditLog_entitas_entitasId_idx" ON "AuditLog"("entitas", "entitasId");

-- CreateIndex
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "Alat" ADD CONSTRAINT "Alat_kategoriId_fkey" FOREIGN KEY ("kategoriId") REFERENCES "Kategori"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnitAlat" ADD CONSTRAINT "UnitAlat_alatId_fkey" FOREIGN KEY ("alatId") REFERENCES "Alat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnitAlat" ADD CONSTRAINT "UnitAlat_peminjamTerakhirId_fkey" FOREIGN KEY ("peminjamTerakhirId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitItem" ADD CONSTRAINT "KitItem_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "Kit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitItem" ADD CONSTRAINT "KitItem_alatId_fkey" FOREIGN KEY ("alatId") REFERENCES "Alat"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Peminjaman" ADD CONSTRAINT "Peminjaman_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Peminjaman" ADD CONSTRAINT "Peminjaman_diprosesOlehId_fkey" FOREIGN KEY ("diprosesOlehId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetailPeminjaman" ADD CONSTRAINT "DetailPeminjaman_peminjamanId_fkey" FOREIGN KEY ("peminjamanId") REFERENCES "Peminjaman"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetailPeminjaman" ADD CONSTRAINT "DetailPeminjaman_alatId_fkey" FOREIGN KEY ("alatId") REFERENCES "Alat"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
