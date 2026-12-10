export interface KategoriSeed {
  key: string; // dipakai alat.ts untuk merujuk kategori
  nama: string;
  deskripsi: string;
}

export const kategoriSeed: KategoriSeed[] = [
  {
    key: 'mikrokontroler',
    nama: 'Mikrokontroler',
    deskripsi: 'Papan pengendali utama untuk proyek IoT.',
  },
  {
    key: 'sensor',
    nama: 'Sensor',
    deskripsi: 'Sensor untuk membaca suhu, jarak, gas, dan besaran lain.',
  },
  {
    key: 'modul',
    nama: 'Aktuator & Modul',
    deskripsi: 'Relay, servo, layar, buzzer, dan modul pendukung lain.',
  },
  {
    key: 'kabel',
    nama: 'Kabel & Konektor',
    deskripsi: 'Kabel jumper dan kabel data.',
  },
  {
    key: 'komponen',
    nama: 'Komponen Elektronik',
    deskripsi: 'Breadboard, resistor, LED, dan komponen dasar.',
  },
];