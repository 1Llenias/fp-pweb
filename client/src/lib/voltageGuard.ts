import type { Alat } from '@fp-pweb/shared';

export interface GuardItem {
  alatId: string;
  nama: string;
  voltage: number | null;
}

export interface CompatibilityWarning {
  id: string;
  severity: 'warning' | 'info';
  title: string;
  message: string;
  recommendedAlat?: Alat;
}

function isLevelConverter(nama: string): boolean {
  const lower = nama.toLowerCase();
  return lower.includes('logic level') || lower.includes('level converter') || lower.includes('level shifter');
}

function isResistor(nama: string): boolean {
  return nama.toLowerCase().includes('resistor');
}

function isLed(nama: string): boolean {
  return /\bled\b/i.test(nama);
}

/**
 * Menganalisis kecocokan teknis & voltase antar komponen di keranjang (Smart Voltage Guard).
 */
export function analyzeCompatibility(
  items: GuardItem[],
  catalogAlat: Iterable<Alat>,
): CompatibilityWarning[] {
  if (items.length === 0) return [];

  const catalog = Array.from(catalogAlat);
  const warnings: CompatibilityWarning[] = [];

  const items33V = items.filter((item) => item.voltage !== null && Math.abs(item.voltage - 3.3) < 0.2);
  const items5V = items.filter((item) => item.voltage !== null && Math.abs(item.voltage - 5) < 0.2);
  const itemsHighV = items.filter((item) => item.voltage !== null && item.voltage >= 12);
  const hasLlc = items.some((item) => isLevelConverter(item.nama));

  // Aturan 1: Mencampur logika 3.3V dan 5V tanpa Logic Level Converter
  if (items33V.length > 0 && items5V.length > 0 && !hasLlc) {
    const nama33 = items33V.map((i) => i.nama).join(', ');
    const nama5 = items5V.map((i) => i.nama).join(', ');
    const recommendedLlc = catalog.find(
      (a) => isLevelConverter(a.nama) && a.stokTersedia > 0,
    );

    warnings.push({
      id: 'voltage-mismatch-33-5',
      severity: 'warning',
      title: 'Peringatan Perbedaan Level Logika (3.3V vs 5V)',
      message: `Keranjang mencampur komponen 3.3V (${nama33}) dengan komponen 5V (${nama5}). Pin GPIO 3.3V berisiko rusak jika dihubungkan langsung ke sinyal 5V tanpa Logic Level Converter.`,
      ...(recommendedLlc ? { recommendedAlat: recommendedLlc } : {}),
    });
  }

  // Aturan 2: Mencampur komponen tegangan tinggi (>= 12V) dengan logika 3.3V / 5V
  if (itemsHighV.length > 0 && (items33V.length > 0 || items5V.length > 0)) {
    const namaHigh = itemsHighV.map((i) => i.nama).join(', ');
    warnings.push({
      id: 'voltage-high-power',
      severity: 'warning',
      title: 'Peringatan Tegangan Tinggi (>= 12V)',
      message: `Komponen tegangan tinggi (${namaHigh}) tidak boleh disambungkan langsung ke pin mikrokontroler 3.3V/5V. Pastikan menggunakan driver, relay, atau regulator eksternal.`,
    });
  }

  // Aturan 3: LED tanpa Resistor pembatas arus
  const hasLedItem = items.some((item) => isLed(item.nama));
  const hasResistorItem = items.some((item) => isResistor(item.nama));
  if (hasLedItem && !hasResistorItem) {
    const recommendedResistor = catalog.find(
      (a) => isResistor(a.nama) && a.stokTersedia > 0,
    );

    warnings.push({
      id: 'led-without-resistor',
      severity: 'info',
      title: 'Rekomendasi Komponen Pelengkap: Resistor',
      message:
        'Anda meminjam LED tanpa resistor pembatas arus. Tambahkan resistor (misal 220 Ohm) agar LED tidak cepat putus.',
      ...(recommendedResistor ? { recommendedAlat: recommendedResistor } : {}),
    });
  }

  return warnings;
}
