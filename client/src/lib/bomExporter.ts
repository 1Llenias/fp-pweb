import type { Peminjaman } from '@fp-pweb/shared';
import { formatDate } from './format';
import { formatKodePeminjaman, getDisplayStatus } from './peminjamanStatus';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Menghasilkan isi file CSV (dengan UTF-8 BOM agar rapi di Excel) untuk Bill of Materials (BOM).
 */
export function buildBomCsv(peminjaman: Peminjaman): string {
  const kode = formatKodePeminjaman(peminjaman);
  const statusLabel = getDisplayStatus(peminjaman.status, peminjaman.tanggalKembali).label;
  const header = [
    'No',
    'Kode Peminjaman',
    'Nama Komponen / Alat',
    'Jumlah',
    'Satuan',
    'Tanggal Pinjam',
    'Tanggal Kembali',
    'Status',
  ];

  const rows = peminjaman.detail.map((item, idx) => [
    idx + 1,
    kode,
    item.alat?.nama ?? item.alatId,
    item.jumlah,
    'unit',
    formatDate(peminjaman.tanggalPinjam),
    formatDate(peminjaman.tanggalKembali),
    statusLabel,
  ]);

  const lines = [header, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/**
 * Menghasilkan tabel Markdown BOM yang siap ditempel ke laporan praktikum atau proposal proyek.
 */
export function buildBomMarkdown(peminjaman: Peminjaman): string {
  const kode = formatKodePeminjaman(peminjaman);
  const statusLabel = getDisplayStatus(peminjaman.status, peminjaman.tanggalKembali).label;
  const totalUnit = peminjaman.detail.reduce((sum, item) => sum + item.jumlah, 0);

  const lines: string[] = [
    `# Bill of Materials (BOM) — ${kode}`,
    '',
    `- **Keperluan:** ${peminjaman.keperluan || '-'}`,
    `- **Jadwal Peminjaman:** ${formatDate(peminjaman.tanggalPinjam)} s/d ${formatDate(peminjaman.tanggalKembali)}`,
    `- **Status:** ${statusLabel}`,
    `- **Total Komponen:** ${peminjaman.detail.length} jenis (${totalUnit} unit)`,
    '',
    '| No | Nama Komponen / Alat | Jumlah |',
    '| :---: | :--- | :---: |',
    ...peminjaman.detail.map(
      (item, idx) => `| ${idx + 1} | ${item.alat?.nama ?? item.alatId} | ${item.jumlah} unit |`,
    ),
    '',
  ];

  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
