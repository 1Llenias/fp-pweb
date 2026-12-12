// Pesan sukses dikirim antar halaman lewat state navigasi:
//   navigate('/alat', { state: { flash: 'Alat berhasil dibuat' } })
export function readFlash(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'flash' in state) {
    const { flash } = state as { flash: unknown };
    if (typeof flash === 'string') return flash;
  }
  return null;
}