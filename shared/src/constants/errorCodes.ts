export const ErrorCodes = {
  // umum
  VALIDATION_ERROR: 'VALIDATION_ERROR', // 400, isi `details` per field
  UNAUTHENTICATED: 'UNAUTHENTICATED', // 401
  FORBIDDEN: 'FORBIDDEN', // 403
  NOT_FOUND: 'NOT_FOUND', // 404
  ROUTE_NOT_FOUND: 'ROUTE_NOT_FOUND', // 404
  CONFLICT: 'CONFLICT', // 409, nilai unik sudah ada
  DATABASE_UNAVAILABLE: 'DATABASE_UNAVAILABLE', // 503
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR', // 500

  // aturan bisnis (semuanya 409)
  HAS_DEPENDENCIES: 'HAS_DEPENDENCIES', // data masih dipakai, tidak bisa dihapus
  INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK', // stok tidak cukup
  INVALID_STATUS_TRANSITION: 'INVALID_STATUS_TRANSITION', // perpindahan status tidak valid
  SCHEDULE_CONFLICT: 'SCHEDULE_CONFLICT', // jadwal peminjaman bentrok
} as const;
export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];