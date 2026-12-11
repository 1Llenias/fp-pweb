import type { Request } from 'express';
import type { PaginatedResponse } from '@fp-pweb/shared';
import { AppError } from './AppError.js';
import { ERR } from './errors.js';

// Nilai default harus sama dengan docs/api-contract.md bagian 4 dan konstanta di @fp-pweb/shared.
// Disalin di sini agar server tidak bergantung pada hasil build `shared` saat runtime.
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
const MAX_PAGE = 1_000_000;

export type SortOrder = 'asc' | 'desc';

export interface ListQueryOptions<S extends string> {
  sortable: readonly S[]; // whitelist kolom yang boleh dipakai untuk sortBy
  defaultSort: S;
  defaultOrder?: SortOrder;
}

export interface ParsedListQuery<S extends string> {
  page: number;
  limit: number;
  skip: number;
  search: string | undefined;
  sortBy: S;
  sortOrder: SortOrder;
}

function teks(nilai: unknown): string | undefined {
  return typeof nilai === 'string' && nilai.trim() !== '' ? nilai.trim() : undefined;
}

// null = ada tetapi tidak valid; fallback dipakai jika parameter tidak dikirim.
function bilanganBulat(mentah: unknown, fallback: number, min: number, max: number): number | null {
  const isi = teks(mentah);
  if (isi === undefined) return fallback;
  const nilai = Number(isi);
  return Number.isInteger(nilai) && nilai >= min && nilai <= max ? nilai : null;
}

// Membaca query standar (page, limit, search, sortBy, sortOrder) dan memvalidasinya.
// Semua kesalahan dikumpulkan dan dilempar sekali sebagai 400 VALIDATION_ERROR.
export function parseListQuery<S extends string>(
  query: Request['query'],
  options: ListQueryOptions<S>,
): ParsedListQuery<S> {
  const details: Record<string, string> = {};

  const page = bilanganBulat(query.page, DEFAULT_PAGE, 1, MAX_PAGE);
  if (page === null) details.page = 'Harus berupa bilangan bulat >= 1';

  const limit = bilanganBulat(query.limit, DEFAULT_LIMIT, 1, MAX_LIMIT);
  if (limit === null) details.limit = `Harus berupa bilangan bulat 1 sampai ${MAX_LIMIT}`;

  const sortMentah = teks(query.sortBy);
  const sortBy =
    sortMentah === undefined
      ? options.defaultSort
      : options.sortable.find((kolom) => kolom === sortMentah);
  if (sortBy === undefined) details.sortBy = `Harus salah satu dari: ${options.sortable.join(', ')}`;

  const orderMentah = teks(query.sortOrder)?.toLowerCase();
  let sortOrder: SortOrder = options.defaultOrder ?? 'asc';
  if (orderMentah !== undefined) {
    if (orderMentah === 'asc' || orderMentah === 'desc') sortOrder = orderMentah;
    else details.sortOrder = 'Harus asc atau desc';
  }

  if (page === null || limit === null || sortBy === undefined || Object.keys(details).length > 0) {
    throw new AppError(400, ERR.validasi, 'Parameter query tidak valid', details);
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    search: teks(query.search),
    sortBy,
    sortOrder,
  };
}

// Membungkus hasil list ke format PaginatedResponse milik D: { items, pagination }.
export function buildPaginated<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResponse<T> {
  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}