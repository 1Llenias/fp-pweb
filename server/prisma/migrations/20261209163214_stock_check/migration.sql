-- This is an empty migration.

ALTER TABLE "Alat" ADD CONSTRAINT "Alat_stok_check"
  CHECK ("stokTotal" >= 0 AND "stokTersedia" >= 0 AND "stokTersedia" <= "stokTotal");

ALTER TABLE "DetailPeminjaman" ADD CONSTRAINT "DetailPeminjaman_jumlah_check"
  CHECK ("jumlah" > 0);

ALTER TABLE "KitItem" ADD CONSTRAINT "KitItem_jumlah_check"
  CHECK ("jumlah" > 0);

ALTER TABLE "Peminjaman" ADD CONSTRAINT "Peminjaman_tanggal_check"
  CHECK ("tanggalKembali" >= "tanggalPinjam");