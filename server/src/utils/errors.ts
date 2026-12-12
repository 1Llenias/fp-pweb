import type { ErrorCode } from '@fp-pweb/shared';

// Kode error yang dipakai modul katalog. `satisfies` memastikan semuanya terdaftar di
// ErrorCode (@fp-pweb/shared); tipe ini hanya dipakai saat kompilasi, bukan saat runtime.
export const ERR = {
  validasi: 'VALIDATION_ERROR',
  tidakAda: 'NOT_FOUND',
  konflik: 'CONFLICT',
  punyaRelasi: 'HAS_DEPENDENCIES',
  stokKurang: 'INSUFFICIENT_STOCK',
  transisiStatus: 'INVALID_STATUS_TRANSITION',
} satisfies Record<string, ErrorCode>;