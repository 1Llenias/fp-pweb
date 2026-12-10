// SKENARIO UJI BAWAAN:
//  - "pjm_1" dan "pjm_2" sama-sama meminta 2 unit ESP32, padahal stok tersedia hanya 2.
//    Setujui pjm_1 dulu (berhasil), lalu setujui pjm_2 -> harus gagal INSUFFICIENT_STOCK,
//    status pjm_2 tetap DIAJUKAN dan stok alat lain di pjm_2 tidak berubah.
//  - Setujui pjm_1 sekali lagi -> harus ditolak (sudah DISETUJUI), stok tidak berubah.
export interface PeminjamanSeed {
  key: string;
  userEmail: string;
  status: 'DIAJUKAN' | 'DITOLAK';
  mulaiHari: number; // selisih hari dari saat seed dijalankan
  durasiHari: number;
  keperluan: string;
  alasanTolak?: string;
  items: Array<{ alat: string; jumlah: number }>; // alat = key dari alat.ts
}

export const peminjamanSeed: PeminjamanSeed[] = [
  {
    key: 'pjm_1',
    userEmail: 'mahasiswa1@iotlab.test',
    status: 'DIAJUKAN',
    mulaiHari: 1,
    durasiHari: 7,
    keperluan: 'Proyek monitoring suhu ruangan',
    items: [
      { alat: 'esp32', jumlah: 2 },
      { alat: 'dht22', jumlah: 2 },
      { alat: 'jumper_mf', jumlah: 10 },
    ],
  },
  {
    key: 'pjm_2',
    userEmail: 'mahasiswa2@iotlab.test',
    status: 'DIAJUKAN',
    mulaiHari: 1,
    durasiHari: 7,
    keperluan: 'Prototipe alarm gas bocor',
    items: [
      { alat: 'esp32', jumlah: 2 },
      { alat: 'mq2', jumlah: 1 },
      { alat: 'buzzer', jumlah: 1 },
    ],
  },
  {
    key: 'pjm_3',
    userEmail: 'mahasiswa2@iotlab.test',
    status: 'DITOLAK',
    mulaiHari: -10,
    durasiHari: 3,
    keperluan: 'Praktikum robotika',
    alasanTolak: 'Jadwal bentrok dengan kelas praktikum lain.',
    items: [{ alat: 'servo', jumlah: 3 }],
  },
  {
    key: 'pjm_4',
    userEmail: 'mahasiswa1@iotlab.test',
    status: 'DIAJUKAN',
    mulaiHari: 3,
    durasiHari: 5,
    keperluan: 'Latihan sensor jarak',
    items: [
      { alat: 'hcsr04', jumlah: 2 },
      { alat: 'uno', jumlah: 1 },
    ],
  },
];