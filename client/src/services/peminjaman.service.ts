import { ApiClientError } from '@/lib/apiClient';
import { PEMINJAMAN_TRANSITIONS, canPerform } from '@/lib/peminjamanStatus';
import type {
  PeminjamanAction,
  PeminjamanDetail,
  PeminjamanItem,
  PeminjamanListParams,
  PeminjamanListResponse,
  PeminjamanRiwayat,
  PeminjamanStatus,
} from '@/types/peminjaman.types';

/**
 * MOCK SERVICE — Modul C.
 *
 * TODO(integrasi): setelah endpoint C tersedia (lihat docs/api-contract-peminjaman.md),
 * ganti isi fungsi di bawah menjadi pemanggilan `apiRequest`:
 *
 *   list   -> apiRequest<PeminjamanListResponse>(`/peminjaman?${query}`)
 *   get    -> apiRequest<PeminjamanDetail>(`/peminjaman/${id}`)
 *   approve-> apiRequest<PeminjamanDetail>(`/peminjaman/${id}/approve`, { method: 'POST' })
 *   reject -> apiRequest<PeminjamanDetail>(`/peminjaman/${id}/reject`, { method: 'POST', body: JSON.stringify({ alasan }) })
 *   return -> apiRequest<PeminjamanDetail>(`/peminjaman/${id}/return`, { method: 'POST' })
 *
 * Halaman tidak perlu diubah saat integrasi: tipe, bentuk respons, dan kode error
 * sudah disamakan dengan kontrak backend.
 */

const MOCK_DELAY_MS = 300;
const NOW = Date.now();
const ACTOR = 'Admin Lab';

const HOUR = 3_600_000;
const DAY = 86_400_000;

function hoursAgo(hours: number): string {
  return new Date(NOW - hours * HOUR).toISOString();
}

function daysFromNow(days: number): string {
  return new Date(NOW + days * DAY).toISOString();
}

const ALAT = {
  esp32: { alatId: 'alat-esp32', alatNama: 'ESP32 DevKit V1', kodeAlat: 'ESP32-01' },
  sensor: { alatId: 'alat-sensor', alatNama: 'Sensor DHT22', kodeAlat: 'SNS-DHT22' },
  multimeter: { alatId: 'alat-multimeter', alatNama: 'Multimeter Digital', kodeAlat: 'MM-02' },
  solder: { alatId: 'alat-solder', alatNama: 'Solder Station', kodeAlat: 'SLD-01' },
  breadboard: { alatId: 'alat-breadboard', alatNama: 'Breadboard 830', kodeAlat: 'BRD-830' },
} as const;

let itemSeq = 0;

function item(
  alat: (typeof ALAT)[keyof typeof ALAT],
  jumlah: number,
  stokTersedia: number,
): PeminjamanItem {
  itemSeq += 1;
  return { id: `item-${itemSeq}`, ...alat, jumlah, stokTersedia };
}

interface MockSeed {
  id: string;
  kode: string;
  peminjamNama: string;
  peminjamEmail: string;
  status: PeminjamanStatus;
  createdAtHoursAgo: number;
  pinjamDaysFromNow: number;
  kembaliDaysFromNow: number;
  items: PeminjamanItem[];
  catatan?: string;
  alasanPenolakan?: string;
  diprosesOleh?: string;
  dikembalikanDaysFromNow?: number;
}

const SEEDS: MockSeed[] = [
  {
    id: 'pjm-01',
    kode: 'PJM-20261210-0014',
    peminjamNama: 'Rani Kusuma',
    peminjamEmail: 'rani@lab.test',
    status: 'DIAJUKAN',
    createdAtHoursAgo: 5,
    pinjamDaysFromNow: 1,
    kembaliDaysFromNow: 4,
    catatan: 'Untuk praktikum IoT modul 3.',
    items: [item(ALAT.esp32, 2, 6), item(ALAT.sensor, 1, 10)],
  },
  {
    id: 'pjm-02',
    kode: 'PJM-20261210-0013',
    peminjamNama: 'Bagus Pratama',
    peminjamEmail: 'bagus@lab.test',
    status: 'DIAJUKAN',
    createdAtHoursAgo: 12,
    pinjamDaysFromNow: 2,
    kembaliDaysFromNow: 5,
    items: [item(ALAT.esp32, 2, 6)],
  },
  {
    id: 'pjm-03',
    kode: 'PJM-20261210-0012',
    peminjamNama: 'Sinta Maharani',
    peminjamEmail: 'sinta@lab.test',
    status: 'DIAJUKAN',
    createdAtHoursAgo: 19,
    pinjamDaysFromNow: 1,
    kembaliDaysFromNow: 3,
    catatan: 'Butuh 5 unit untuk kelas, mohon dicek stoknya.',
    items: [item(ALAT.solder, 5, 2)],
  },
  {
    id: 'pjm-04',
    kode: 'PJM-20261209-0011',
    peminjamNama: 'Dimas Saputra',
    peminjamEmail: 'dimas@lab.test',
    status: 'DISETUJUI',
    createdAtHoursAgo: 28,
    pinjamDaysFromNow: -1,
    kembaliDaysFromNow: 2,
    diprosesOleh: ACTOR,
    items: [item(ALAT.multimeter, 1, 4)],
  },
  {
    id: 'pjm-05',
    kode: 'PJM-20261209-0010',
    peminjamNama: 'Ayu Lestari',
    peminjamEmail: 'ayu@lab.test',
    status: 'DISETUJUI',
    createdAtHoursAgo: 38,
    pinjamDaysFromNow: -3,
    kembaliDaysFromNow: -1,
    diprosesOleh: ACTOR,
    items: [item(ALAT.esp32, 1, 6), item(ALAT.breadboard, 2, 8)],
  },
  {
    id: 'pjm-06',
    kode: 'PJM-20261208-0009',
    peminjamNama: 'Fajar Nugroho',
    peminjamEmail: 'fajar@lab.test',
    status: 'DIKEMBALIKAN',
    createdAtHoursAgo: 57,
    pinjamDaysFromNow: -5,
    kembaliDaysFromNow: -2,
    diprosesOleh: ACTOR,
    dikembalikanDaysFromNow: -1,
    items: [item(ALAT.sensor, 2, 10)],
  },
  {
    id: 'pjm-07',
    kode: 'PJM-20261208-0008',
    peminjamNama: 'Nadia Putri',
    peminjamEmail: 'nadia@lab.test',
    status: 'DITOLAK',
    createdAtHoursAgo: 69,
    pinjamDaysFromNow: 1,
    kembaliDaysFromNow: 3,
    diprosesOleh: ACTOR,
    alasanPenolakan: 'Alat sedang dipakai untuk praktikum kelas lain pada tanggal tersebut.',
    items: [item(ALAT.solder, 1, 2)],
  },
  {
    id: 'pjm-08',
    kode: 'PJM-20261207-0007',
    peminjamNama: 'Rizky Hidayat',
    peminjamEmail: 'rizky@lab.test',
    status: 'DIKEMBALIKAN',
    createdAtHoursAgo: 84,
    pinjamDaysFromNow: -7,
    kembaliDaysFromNow: -4,
    diprosesOleh: ACTOR,
    dikembalikanDaysFromNow: -3,
    items: [item(ALAT.multimeter, 2, 4)],
  },
  {
    id: 'pjm-09',
    kode: 'PJM-20261207-0006',
    peminjamNama: 'Putri Anggraini',
    peminjamEmail: 'putri@lab.test',
    status: 'DIBATALKAN',
    createdAtHoursAgo: 91,
    pinjamDaysFromNow: 2,
    kembaliDaysFromNow: 5,
    items: [item(ALAT.esp32, 1, 6)],
  },
  {
    id: 'pjm-10',
    kode: 'PJM-20261206-0005',
    peminjamNama: 'Yoga Prakoso',
    peminjamEmail: 'yoga@lab.test',
    status: 'DISETUJUI',
    createdAtHoursAgo: 108,
    pinjamDaysFromNow: -2,
    kembaliDaysFromNow: 2,
    diprosesOleh: ACTOR,
    items: [item(ALAT.esp32, 3, 6)],
  },
  {
    id: 'pjm-11',
    kode: 'PJM-20261206-0004',
    peminjamNama: 'Laras Wulandari',
    peminjamEmail: 'laras@lab.test',
    status: 'DIAJUKAN',
    createdAtHoursAgo: 117,
    pinjamDaysFromNow: 3,
    kembaliDaysFromNow: 6,
    items: [item(ALAT.sensor, 1, 10)],
  },
  {
    id: 'pjm-12',
    kode: 'PJM-20261205-0003',
    peminjamNama: 'Bayu Setiawan',
    peminjamEmail: 'bayu@lab.test',
    status: 'DITOLAK',
    createdAtHoursAgo: 130,
    pinjamDaysFromNow: 2,
    kembaliDaysFromNow: 4,
    diprosesOleh: ACTOR,
    alasanPenolakan: 'Pengajuan melewati batas maksimal 3 item per mahasiswa.',
    items: [item(ALAT.breadboard, 2, 8)],
  },
  {
    id: 'pjm-13',
    kode: 'PJM-20261205-0002',
    peminjamNama: 'Citra Amelia',
    peminjamEmail: 'citra@lab.test',
    status: 'DISETUJUI',
    createdAtHoursAgo: 141,
    pinjamDaysFromNow: -1,
    kembaliDaysFromNow: 3,
    diprosesOleh: ACTOR,
    items: [item(ALAT.solder, 1, 2)],
  },
  {
    id: 'pjm-14',
    kode: 'PJM-20261204-0001',
    peminjamNama: 'Andi Firmansyah',
    peminjamEmail: 'andi@lab.test',
    status: 'DIKEMBALIKAN',
    createdAtHoursAgo: 156,
    pinjamDaysFromNow: -6,
    kembaliDaysFromNow: -3,
    diprosesOleh: ACTOR,
    dikembalikanDaysFromNow: -3,
    items: [item(ALAT.sensor, 3, 10)],
  },
];

function buildRiwayat(seed: MockSeed, createdAt: string): PeminjamanRiwayat[] {
  const [masuk, diproses, selesai] = [
    createdAt,
    new Date(Date.parse(createdAt) + 2 * HOUR).toISOString(),
    new Date(Date.parse(createdAt) + 26 * HOUR).toISOString(),
  ];

  const entries: PeminjamanRiwayat[] = [
    { id: `${seed.id}-r1`, at: masuk, oleh: seed.peminjamNama, aksi: 'DIAJUKAN' },
  ];

  if (seed.status === 'DIAJUKAN') return entries;

  if (seed.status === 'DIBATALKAN') {
    entries.push({ id: `${seed.id}-r2`, at: diproses, oleh: seed.peminjamNama, aksi: 'DIBATALKAN' });
    return entries;
  }

  entries.push({
    id: `${seed.id}-r2`,
    at: diproses,
    oleh: seed.diprosesOleh ?? ACTOR,
    aksi: seed.status === 'DITOLAK' ? 'DITOLAK' : 'DISETUJUI',
    catatan: seed.alasanPenolakan,
  });

  if (seed.status === 'DIKEMBALIKAN') {
    entries.push({
      id: `${seed.id}-r3`,
      at: seed.dikembalikanDaysFromNow
        ? daysFromNow(seed.dikembalikanDaysFromNow)
        : selesai,
      oleh: ACTOR,
      aksi: 'DIKEMBALIKAN',
    });
  }

  return entries;
}

function toDetail(seed: MockSeed): PeminjamanDetail {
  const createdAt = hoursAgo(seed.createdAtHoursAgo);
  return {
    id: seed.id,
    kode: seed.kode,
    peminjamNama: seed.peminjamNama,
    peminjamEmail: seed.peminjamEmail,
    status: seed.status,
    tanggalPinjam: daysFromNow(seed.pinjamDaysFromNow),
    tanggalKembaliRencana: daysFromNow(seed.kembaliDaysFromNow),
    createdAt,
    jumlahItem: seed.items.length,
    totalUnit: seed.items.reduce((total, row) => total + row.jumlah, 0),
    catatan: seed.catatan,
    alasanPenolakan: seed.alasanPenolakan,
    diprosesOleh: seed.diprosesOleh,
    tanggalDikembalikan:
      seed.status === 'DIKEMBALIKAN' && seed.dikembalikanDaysFromNow !== undefined
        ? daysFromNow(seed.dikembalikanDaysFromNow)
        : undefined,
    items: seed.items.map((row) => ({ ...row })),
    riwayat: buildRiwayat(seed, createdAt),
  };
}

const db: PeminjamanDetail[] = SEEDS.map(toDetail);

function delay(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, MOCK_DELAY_MS);
  });
}

function clone(record: PeminjamanDetail): PeminjamanDetail {
  return structuredClone(record);
}

function notFound(): ApiClientError {
  return new ApiClientError(404, 'NOT_FOUND', 'Pengajuan tidak ditemukan');
}

function transition(id: string, action: PeminjamanAction, alasan?: string): Promise<PeminjamanDetail> {
  return (async () => {
    await delay();

    const record = db.find((row) => row.id === id);
    if (!record) throw notFound();

    if (!canPerform(record.status, action)) {
      throw new ApiClientError(
        409,
        'INVALID_STATUS_TRANSITION',
        'Pengajuan sudah diproses. Muat ulang data.',
      );
    }

    if (action === 'approve') {
      const kurang = record.items.find((row) => row.jumlah > row.stokTersedia);
      if (kurang) {
        throw new ApiClientError(409, 'INSUFFICIENT_STOCK', `Stok ${kurang.alatNama} tidak cukup`, {
          alatId: kurang.alatId,
          diminta: kurang.jumlah,
          tersedia: kurang.stokTersedia,
        });
      }
      record.items.forEach((row) => {
        row.stokTersedia -= row.jumlah;
      });
      record.diprosesOleh = ACTOR;
    }

    if (action === 'reject') {
      const trimmed = (alasan ?? '').trim();
      if (trimmed.length < 5) {
        throw new ApiClientError(
          400,
          'REJECTION_REASON_REQUIRED',
          'Alasan penolakan minimal 5 karakter',
        );
      }
      record.alasanPenolakan = trimmed;
      record.diprosesOleh = ACTOR;
    }

    if (action === 'return') {
      record.items.forEach((row) => {
        row.stokTersedia += row.jumlah;
      });
      record.tanggalDikembalikan = new Date().toISOString();
    }

    record.status = PEMINJAMAN_TRANSITIONS[action].to;
    record.riwayat.push({
      id: `${record.id}-r${record.riwayat.length + 1}`,
      at: new Date().toISOString(),
      oleh: action === 'reject' || action === 'approve' || action === 'return'
        ? ACTOR
        : record.peminjamNama,
      aksi: PEMINJAMAN_TRANSITIONS[action].to,
      catatan: action === 'reject' ? alasan?.trim() : undefined,
    });

    return clone(record);
  })();
}

export const peminjamanService = {
  async list(params: PeminjamanListParams = {}): Promise<PeminjamanListResponse> {
    await delay();

    const search = (params.search ?? '').trim().toLowerCase();
    const status = params.status && params.status !== 'ALL' ? params.status : undefined;

    let rows = [...db];

    if (status) {
      rows = rows.filter((row) => row.status === status);
    }

    if (search) {
      rows = rows.filter(
        (row) =>
          row.kode.toLowerCase().includes(search) ||
          row.peminjamNama.toLowerCase().includes(search) ||
          row.peminjamEmail.toLowerCase().includes(search),
      );
    }

    const sortBy = params.sortBy ?? 'createdAt';
    const direction = params.sortOrder === 'asc' ? 1 : -1;
    rows.sort((a, b) => {
      if (sortBy === 'peminjamNama') {
        return a.peminjamNama.localeCompare(b.peminjamNama) * direction;
      }
      return (Date.parse(a[sortBy]) - Date.parse(b[sortBy])) * direction;
    });

    const limit = Math.min(50, Math.max(1, params.limit ?? 5));
    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(Math.max(1, params.page ?? 1), totalPages);
    const start = (page - 1) * limit;

    return {
      items: rows.slice(start, start + limit).map((row) => ({
        id: row.id,
        kode: row.kode,
        peminjamNama: row.peminjamNama,
        peminjamEmail: row.peminjamEmail,
        status: row.status,
        tanggalPinjam: row.tanggalPinjam,
        tanggalKembaliRencana: row.tanggalKembaliRencana,
        jumlahItem: row.jumlahItem,
        totalUnit: row.totalUnit,
        createdAt: row.createdAt,
      })),
      pagination: { page, limit, total, totalPages },
    };
  },

  async get(id: string): Promise<PeminjamanDetail> {
    await delay();
    const record = db.find((row) => row.id === id);
    if (!record) throw notFound();
    return clone(record);
  },

  approve: (id: string) => transition(id, 'approve'),

  reject: (id: string, alasan: string) => transition(id, 'reject', alasan),

  return: (id: string) => transition(id, 'return'),
};
