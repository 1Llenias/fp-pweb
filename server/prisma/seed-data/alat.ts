export type StatusUnitSeed = 'READY' | 'DIPINJAM' | 'MAINTENANCE' | 'RUSAK';

export interface UnitSeed {
  kode: string;
  status?: StatusUnitSeed; // default READY
  catatanKondisi?: string;
}

export interface AlatSeed {
  key: string; // dipakai kit.ts dan peminjaman.ts untuk merujuk alat
  nama: string;
  kategori: string; // key dari kategori.ts
  deskripsi: string;
  lokasi: string;
  hargaGanti: number;
  voltage?: number;
  bolehAutoApprove?: boolean;
  // Alat BULK (kabel, resistor, LED): isi stokTotal.
  stokTotal?: number;
  // Alat dengan UNIT (ESP32, Arduino): isi units. Stok dihitung dari units.
  units?: UnitSeed[];
  starterCodeArduino?: string;
  starterCodePlatformio?: string;
}

// Aturan stok hibrida (satu sumber kebenaran untuk seed):
//  - alat dengan units : stokTotal = jumlah seluruh unit, stokTersedia = jumlah unit READY
//  - alat bulk         : stokTersedia = stokTotal
export function hitungStok(alat: AlatSeed) {
  if (alat.units && alat.units.length > 0) {
    return {
      lacakUnit: true,
      stokTotal: alat.units.length,
      stokTersedia: alat.units.filter((u) => (u.status ?? 'READY') === 'READY').length,
    };
  }
  const total = alat.stokTotal ?? 0;
  return { lacakUnit: false, stokTotal: total, stokTersedia: total };
}

const esp32Arduino = `// Blink LED bawaan ESP32 DevKit (GPIO 2)
const int LED_PIN = 2;

void setup() {
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}`;

const esp32PlatformIO = `; platformio.ini
[env:esp32dev]
platform = espressif32
board = esp32dev
framework = arduino
monitor_speed = 115200

// src/main.cpp
#include <Arduino.h>

const int LED_PIN = 2;

void setup() {
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}`;

const unoArduino = `// Blink LED bawaan Arduino Uno (pin 13)
void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(1000);
  digitalWrite(LED_BUILTIN, LOW);
  delay(1000);
}`;

const unoPlatformIO = `; platformio.ini
[env:uno]
platform = atmelavr
board = uno
framework = arduino
monitor_speed = 9600

// src/main.cpp
#include <Arduino.h>

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(1000);
  digitalWrite(LED_BUILTIN, LOW);
  delay(1000);
}`;

export const alatSeed: AlatSeed[] = [
  // --- Mikrokontroler (dengan unit) ---
  {
    key: 'esp32',
    nama: 'ESP32 DevKit V1',
    kategori: 'mikrokontroler',
    deskripsi: 'Mikrokontroler dual-core dengan WiFi dan Bluetooth, logika 3.3V.',
    lokasi: 'Rak A1',
    hargaGanti: 85000,
    voltage: 3.3,
    units: [
      { kode: 'ESP32-01' },
      { kode: 'ESP32-02' },
      { kode: 'ESP32-03', status: 'MAINTENANCE', catatanKondisi: 'Port USB longgar, menunggu perbaikan.' },
    ],
    starterCodeArduino: esp32Arduino,
    starterCodePlatformio: esp32PlatformIO,
  },
  {
    key: 'uno',
    nama: 'Arduino Uno R3',
    kategori: 'mikrokontroler',
    deskripsi: 'Papan Arduino klasik berbasis ATmega328P, logika 5V.',
    lokasi: 'Rak A1',
    hargaGanti: 120000,
    voltage: 5,
    units: [{ kode: 'UNO-01' }, { kode: 'UNO-02' }],
    starterCodeArduino: unoArduino,
    starterCodePlatformio: unoPlatformIO,
  },

  // --- Sensor (bulk) ---
  {
    key: 'dht22',
    nama: 'Sensor Suhu & Kelembapan DHT22',
    kategori: 'sensor',
    deskripsi: 'Sensor digital suhu dan kelembapan, kompatibel 3.3V dan 5V.',
    lokasi: 'Rak B1',
    hargaGanti: 45000,
    voltage: 3.3,
    stokTotal: 10,
  },
  {
    key: 'hcsr04',
    nama: 'Sensor Jarak Ultrasonik HC-SR04',
    kategori: 'sensor',
    deskripsi: 'Sensor jarak ultrasonik 2-400 cm, bekerja pada 5V.',
    lokasi: 'Rak B1',
    hargaGanti: 15000,
    voltage: 5,
    stokTotal: 8,
  },
  {
    key: 'mq2',
    nama: 'Sensor Gas MQ-2',
    kategori: 'sensor',
    deskripsi: 'Sensor gas dan asap (LPG, metana), pemanas membutuhkan 5V.',
    lokasi: 'Rak B2',
    hargaGanti: 20000,
    voltage: 5,
    stokTotal: 5,
  },

  // --- Aktuator & Modul (bulk) ---
  {
    key: 'relay',
    nama: 'Modul Relay 1 Channel 5V',
    kategori: 'modul',
    deskripsi: 'Relay 1 channel untuk mengendalikan beban AC/DC.',
    lokasi: 'Rak C1',
    hargaGanti: 12000,
    voltage: 5,
    stokTotal: 6,
  },
  {
    key: 'servo',
    nama: 'Servo SG90',
    kategori: 'modul',
    deskripsi: 'Servo mikro 180 derajat.',
    lokasi: 'Rak C1',
    hargaGanti: 25000,
    voltage: 5,
    stokTotal: 8,
  },
  {
    key: 'oled',
    nama: 'OLED SSD1306 0.96" I2C',
    kategori: 'modul',
    deskripsi: 'Layar OLED monokrom 128x64 dengan antarmuka I2C.',
    lokasi: 'Rak C2',
    hargaGanti: 35000,
    voltage: 3.3,
    stokTotal: 6,
  },
  {
    key: 'buzzer',
    nama: 'Buzzer Aktif 5V',
    kategori: 'modul',
    deskripsi: 'Buzzer aktif untuk alarm sederhana.',
    lokasi: 'Rak C2',
    hargaGanti: 5000,
    voltage: 5,
    stokTotal: 10,
  },
  {
    key: 'llc',
    nama: 'Logic Level Converter 4 Channel',
    kategori: 'modul',
    deskripsi: 'Penyesuai level logika 3.3V <-> 5V.',
    lokasi: 'Rak C2',
    hargaGanti: 8000,
    stokTotal: 6,
  },

  // --- Kabel & Konektor (bulk) ---
  {
    key: 'jumper_mm',
    nama: 'Kabel Jumper Male-Male (pack 40)',
    kategori: 'kabel',
    deskripsi: 'Kabel jumper male-male untuk breadboard.',
    lokasi: 'Laci D1',
    hargaGanti: 10000,
    stokTotal: 30,
    bolehAutoApprove: true,
  },
  {
    key: 'jumper_mf',
    nama: 'Kabel Jumper Male-Female (pack 40)',
    kategori: 'kabel',
    deskripsi: 'Kabel jumper male-female untuk menghubungkan modul.',
    lokasi: 'Laci D1',
    hargaGanti: 10000,
    stokTotal: 30,
    bolehAutoApprove: true,
  },
  {
    key: 'usb_micro',
    nama: 'Kabel USB Micro',
    kategori: 'kabel',
    deskripsi: 'Kabel data dan daya USB Micro-B.',
    lokasi: 'Laci D2',
    hargaGanti: 15000,
    stokTotal: 10,
  },

  // --- Komponen Elektronik (bulk) ---
  {
    key: 'breadboard',
    nama: 'Breadboard 830 Titik',
    kategori: 'komponen',
    deskripsi: 'Breadboard full-size 830 titik.',
    lokasi: 'Laci E1',
    hargaGanti: 20000,
    stokTotal: 10,
    bolehAutoApprove: true,
  },
  {
    key: 'resistor220',
    nama: 'Resistor 220 Ohm',
    kategori: 'komponen',
    deskripsi: 'Resistor 220 ohm 1/4 W, per buah.',
    lokasi: 'Laci E2',
    hargaGanti: 200,
    stokTotal: 100,
    bolehAutoApprove: true,
  },
  {
    key: 'led5mm',
    nama: 'LED 5mm Merah',
    kategori: 'komponen',
    deskripsi: 'LED merah 5mm, per buah.',
    lokasi: 'Laci E2',
    hargaGanti: 300,
    stokTotal: 100,
    bolehAutoApprove: true,
  },
];