import { useEffect, useState } from 'react';

// Menunda perubahan nilai agar tidak memanggil API di setiap ketikan (dipakai untuk kotak pencarian).
export function useDebounce<T>(value: T, delayMs = 400): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}