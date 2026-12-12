const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export function formatRupiah(nilai: number | null): string {
  return nilai === null ? '-' : rupiah.format(nilai);
}

export function formatVoltase(nilai: number | null): string {
  return nilai === null ? '-' : `${nilai} V`;
}