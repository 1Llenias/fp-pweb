type QueryValue = string | number | boolean | null | undefined;

// Mengubah objek parameter menjadi query string ("?page=1&search=abc").
// Nilai kosong (undefined, null, string kosong) dilewati.
export function buildQueryString(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const hasil = search.toString();
  return hasil ? `?${hasil}` : '';
}