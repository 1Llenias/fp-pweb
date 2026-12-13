import { ApiClientError } from '@/lib/apiClient';

// Pesan error yang aman ditampilkan ke pengguna (untuk ErrorBanner).
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.message;
  // fetch() melempar TypeError jika server tidak terjangkau.
  if (error instanceof TypeError) return 'Tidak dapat terhubung ke server. Periksa koneksi Anda.';
  if (error instanceof Error) return error.message;
  return 'Terjadi kesalahan yang tidak diketahui.';
}

// Mengambil pesan per field dari error validasi API.
// Bentuk dari server: error.details = { namaField: "pesan" } (lihat docs/api-contract.md).
// Hasilnya dipasang ke prop `error` pada FormField.
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiClientError)) return {};
  const details = error.details;
  if (typeof details !== 'object' || details === null) return {};

  const hasil: Record<string, string> = {};
  for (const [field, pesan] of Object.entries(details)) {
    if (typeof pesan === 'string') hasil[field] = pesan;
  }
  return hasil;
}