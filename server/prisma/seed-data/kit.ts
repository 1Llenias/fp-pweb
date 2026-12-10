export interface KitSeed {
  key: string;
  nama: string;
  deskripsi: string;
  items: Array<{ alat: string; jumlah: number }>; // alat = key dari alat.ts
}

export const kitSeed: KitSeed[] = [
  {
    key: 'monitoring_suhu',
    nama: 'Starter Kit Monitoring Suhu',
    deskripsi: 'Paket dasar untuk memantau suhu dan kelembapan dengan ESP32 dan layar OLED.',
    items: [
      { alat: 'esp32', jumlah: 1 },
      { alat: 'dht22', jumlah: 1 },
      { alat: 'oled', jumlah: 1 },
      { alat: 'breadboard', jumlah: 1 },
      { alat: 'jumper_mf', jumlah: 1 },
    ],
  },
  {
    key: 'alarm_gas',
    nama: 'Starter Kit Alarm Gas Bocor',
    deskripsi: 'Paket untuk membuat pendeteksi gas bocor dengan alarm buzzer.',
    items: [
      { alat: 'esp32', jumlah: 1 },
      { alat: 'mq2', jumlah: 1 },
      { alat: 'buzzer', jumlah: 1 },
      { alat: 'llc', jumlah: 1 },
      { alat: 'breadboard', jumlah: 1 },
    ],
  },
];