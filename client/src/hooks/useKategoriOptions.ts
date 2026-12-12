import { useEffect, useState } from 'react';
import type { SelectOption } from '@fp-pweb/shared';
import { getErrorMessage } from '@/lib/formErrors';
import { dropdownService } from '@/services/dropdown.service';

// Memuat pilihan kategori dari GET /dropdown/kategori untuk filter dan formulir.
export function useKategoriOptions() {
  const [options, setOptions] = useState<SelectOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    dropdownService
      .kategori()
      .then((data) => {
        if (active) setOptions(data);
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { options, isLoading, error };
}