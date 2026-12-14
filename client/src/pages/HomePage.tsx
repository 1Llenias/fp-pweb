import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import type { Alat, PaginatedResponse, SelectOption, TrustRincian } from '@fp-pweb/shared';
import { IotTileIcon, type IotTileKind } from '@/components/atoms/IotOrigamiArt';
import { IotLightShell } from '@/components/templates/IotLightShell';
import { useAuth } from '@/context/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';
import { useHealth } from '@/hooks/useHealth';
import { getAlatImageSrc } from '@/lib/alatImages';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/formErrors';
import { formatRupiah, formatVoltase } from '@/lib/format';
import { alatService } from '@/services/alat.service';
import { dropdownService } from '@/services/dropdown.service';
import { trustService } from '@/services/trust.service';

type QuickTab = 'all' | 'tersedia' | 'berunit';

const QUICK_TABS: Array<{ id: QuickTab; label: string }> = [
  { id: 'all', label: 'Semua Alat' },
  { id: 'tersedia', label: 'Stok Tersedia' },
  { id: 'berunit', label: 'Lacak Unit' },
];

const FEATURE_HIGHLIGHTS: Array<{
  icon: IotTileKind;
  title: string;
  desc: string;
}> = [
  {
    icon: 'cpu',
    title: 'Stok Real-Time',
    desc: 'Ketersediaan mikrokontroler & sensor dihitung akurat dari NeonDB.',
  },
  {
    icon: 'shield',
    title: 'Transaksi Atomik',
    desc: 'Persetujuan & potongan stok dijamin konsisten tanpa selisih.',
  },
  {
    icon: 'code',
    title: 'Pinout & Starter Code',
    desc: 'Akses datasheet, Arduino & PlatformIO langsung di detail alat.',
  },
  {
    icon: 'clipboard',
    title: 'Audit & Trust Score',
    desc: 'Pengembalian tepat waktu tercatat dan membuka jalur auto-approve.',
  },
];

const HOW_TO_STEPS: Array<{
  step: string;
  icon: IotTileKind;
  title: string;
  desc: string;
}> = [
  {
    step: '1',
    icon: 'search',
    title: '1. Pilih Perangkat IoT',
    desc: 'Kenali komponen lewat foto, voltase, dan stok tersedia.',
  },
  {
    step: '2',
    icon: 'calendar',
    title: '2. Ajukan Jadwal',
    desc: 'Tentukan tanggal pinjam dan jumlah item kebutuhan.',
  },
  {
    step: '3',
    icon: 'shield',
    title: '3. Verifikasi Admin',
    desc: 'Admin menyetujui atau sistem auto-approve jika memenuhi syarat.',
  },
  {
    step: '4',
    icon: 'check',
    title: '4. Pakai & Kembalikan',
    desc: 'Kembalikan tepat waktu untuk menjaga skor kepercayaan.',
  },
];

function AlatPhotoThumb({ alat }: { alat: Alat }) {
  const src = getAlatImageSrc(alat);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative h-44 w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#F4F8FF] via-white to-[#E6F1FF]">
      {src && !imgFailed ? (
        <img
          src={src}
          alt={alat.nama}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#1462D8]/60">
          <IotTileIcon kind="cpu" />
          <span className="text-[11px] font-semibold">{alat.kategori?.nama ?? 'Perangkat IoT'}</span>
        </div>
      )}

      {/* Subtle top-left category pill & top-right feature badge */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#1462D8] shadow-sm backdrop-blur-xs">
          {alat.kategori?.nama ?? 'Umum'}
        </span>
        {(alat.bolehAutoApprove || alat.lacakUnit) && (
          <span
            className={cn(
              'inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-sm',
              alat.bolehAutoApprove
                ? 'bg-emerald-500/95 text-white'
                : 'bg-[#0F4CB8]/90 text-white',
            )}
          >
            {alat.bolehAutoApprove ? 'Auto-Approve' : 'Berunit'}
          </span>
        )}
      </div>
    </div>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const { data: health, isLoading: isHealthLoading, isError: isHealthError } = useHealth();

  const [activeTab, setActiveTab] = useState<QuickTab>('all');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput.trim(), 250);
  const [kategoriId, setKategoriId] = useState('');
  const [sortBy, setSortBy] = useState<'stokTersedia' | 'nama' | 'createdAt'>('stokTersedia');

  const [kategoriOptions, setKategoriOptions] = useState<SelectOption[]>([]);
  const [alatData, setAlatData] = useState<PaginatedResponse<Alat> | null>(null);
  const [totalAlatSemua, setTotalAlatSemua] = useState<number | null>(null);
  const [isLoadingAlat, setIsLoadingAlat] = useState(true);
  const [alatError, setAlatError] = useState<string | null>(null);

  const [myTrust, setMyTrust] = useState<{ trustScore: number; rincian: TrustRincian } | null>(
    null,
  );

  useEffect(() => {
    let active = true;

    dropdownService
      .kategori()
      .then((opts) => {
        if (active) setKategoriOptions(opts);
      })
      .catch(() => {
        // Non-blocking
      });

    alatService
      .list({ limit: 1 })
      .then((res) => {
        if (active) setTotalAlatSemua(res.pagination.total);
      })
      .catch(() => {
        // Non-blocking
      });

    trustService
      .saya()
      .then((res) => {
        if (active) setMyTrust({ trustScore: res.trustScore, rincian: res.rincian });
      })
      .catch(() => {
        // Non-blocking
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoadingAlat(true);
    setAlatError(null);

    alatService
      .list({
        search: debouncedSearch || undefined,
        kategoriId: kategoriId || undefined,
        tersedia: activeTab === 'tersedia' ? true : undefined,
        lacakUnit: activeTab === 'berunit' ? true : undefined,
        sortBy,
        sortOrder: sortBy === 'nama' ? 'asc' : 'desc',
        page: 1,
        limit: 8,
      })
      .then((res) => {
        if (active) setAlatData(res);
      })
      .catch((err: unknown) => {
        if (active) setAlatError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setIsLoadingAlat(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab, debouncedSearch, kategoriId, sortBy]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    document.getElementById('katalog-pilihan')?.scrollIntoView({ behavior: 'smooth' });
  }

  const dbStatusLabel = isHealthLoading
    ? 'Memeriksa'
    : isHealthError || !health
      ? 'Offline'
      : health.database === 'connected'
        ? 'Terhubung'
        : 'Siaga';

  const heroContent = (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-xs sm:text-5xl">
        PINJAM ALAT LAB
      </h1>

      <p className="font-serif text-lg italic text-sky-100/95">
        Laboratorium IoT · Departemen Teknologi Informasi ITS
      </p>

      <p className="max-w-lg text-sm leading-relaxed text-sky-50/90">
        Halo, <strong className="font-semibold text-white">{user?.name ?? 'Mahasiswa'}</strong> —
        kelola peminjaman mikrokontroler, sensor, dan perangkat praktikum dengan stok real-time dan
        riwayat audit yang transparan.
      </p>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Link
          to="/alat"
          className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#1462D8] shadow-[0_10px_25px_-6px_rgba(9,45,112,0.45)] transition-transform hover:-translate-y-0.5 hover:bg-sky-50"
        >
          Jelajahi Katalog Alat
          <span aria-hidden="true">→</span>
        </Link>
        <Link
          to="/peminjaman/baru"
          className="inline-flex items-center gap-2 rounded-full border border-white/45 bg-white/15 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/25"
        >
          Ajukan Peminjaman
        </Link>
        {user?.role === 'ADMIN' && (
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-[#0A3FA0]/45 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-[#0A3FA0]/70"
          >
            Dashboard Admin
          </Link>
        )}
      </div>
    </div>
  );

  const floatingSearchCard = (
    <div className="space-y-0">
      <div className="flex flex-wrap items-end gap-1.5 pl-3">
        {QUICK_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'rounded-t-xl px-4 py-2 text-xs font-semibold transition-all sm:text-sm',
                active
                  ? 'bg-white text-[#1462D8] shadow-[0_-4px_12px_rgba(14,76,178,0.12)]'
                  : 'bg-white/75 text-slate-600 backdrop-blur-xs hover:bg-white/95 hover:text-[#1462D8]',
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleSearchSubmit}
        className="grid gap-3 rounded-2xl rounded-tl-none border border-sky-100 bg-white p-4 shadow-[0_16px_38px_-12px_rgba(15,82,190,0.22)] sm:grid-cols-[1.5fr_1fr_1fr_auto] sm:items-end"
      >
        <div>
          <label
            htmlFor="home-search"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400"
          >
            Cari Perangkat IoT
          </label>
          <input
            id="home-search"
            type="text"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="ESP32, Arduino, DHT22, resistor, breadboard..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#1E7AE8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200"
          />
        </div>

        <div>
          <label
            htmlFor="home-kategori"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400"
          >
            Kategori
          </label>
          <select
            id="home-kategori"
            value={kategoriId}
            onChange={(event) => setKategoriId(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#1E7AE8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200"
          >
            <option value="">Semua Kategori</option>
            {kategoriOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="home-sort"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400"
          >
            Urutkan
          </label>
          <select
            id="home-sort"
            value={sortBy}
            onChange={(event) =>
              setSortBy(event.target.value as 'stokTersedia' | 'nama' | 'createdAt')
            }
            className="w-full rounded-xl border border-slate-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#1E7AE8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200"
          >
            <option value="stokTersedia">Stok Terbanyak</option>
            <option value="nama">Nama (A–Z)</option>
            <option value="createdAt">Terbaru Ditambahkan</option>
          </select>
        </div>

        <button
          type="submit"
          className="h-[42px] rounded-xl bg-gradient-to-r from-[#1462D8] to-[#2B8EF2] px-6 text-sm font-bold text-white shadow-[0_8px_20px_-6px_rgba(20,98,216,0.55)] transition-all hover:brightness-105"
        >
          Cari
        </button>
      </form>
    </div>
  );

  const footerBand = (
    <div className="relative overflow-hidden bg-gradient-to-r from-[#0E59D3] via-[#1C77E6] to-[#3B9BF8] text-white">
      <div className="mx-auto grid max-w-[1380px] gap-6 px-6 py-9 lg:grid-cols-[1.4fr_1fr] lg:items-center lg:px-10">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          <div className="space-y-1">
            <p className="text-2xl font-black tracking-tight sm:text-3xl">
              {totalAlatSemua ?? '—'}
            </p>
            <p className="text-xs font-medium text-sky-100">Jenis Alat Lab</p>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black tracking-tight sm:text-3xl">
              {kategoriOptions.length || '—'}
            </p>
            <p className="text-xs font-medium text-sky-100">Kategori Perangkat</p>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black tracking-tight sm:text-3xl">
              {myTrust ? myTrust.trustScore : '—'}
            </p>
            <p className="text-xs font-medium text-sky-100">Trust Score Anda</p>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black tracking-tight sm:text-3xl">{dbStatusLabel}</p>
            <p className="text-xs font-medium text-sky-100">Status NeonDB</p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/25 bg-white/15 p-5 backdrop-blur-xs">
          <p className="text-sm font-medium leading-relaxed text-white">
            “Seluruh persetujuan, pengembalian, dan perubahan stok berjalan dalam satu transaksi
            basis data sehingga data lab selalu akurat untuk seluruh mahasiswa.”
          </p>
          <p className="mt-2.5 text-xs font-semibold text-sky-100">
            ET234305 Pemrograman Web · Departemen Teknologi Informasi ITS
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <IotLightShell
      heroVariant="user"
      heroContent={heroContent}
      floatingOverlap={floatingSearchCard}
      footerBand={footerBand}
    >
      {/* 1. 4-Column IoT Feature Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURE_HIGHLIGHTS.map((feat) => (
          <div
            key={feat.title}
            className="flex items-start gap-3.5 rounded-2xl border border-sky-100/80 bg-white/95 p-4 shadow-[0_8px_24px_-12px_rgba(20,98,216,0.16)]"
          >
            <IotTileIcon kind={feat.icon} />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-800">{feat.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{feat.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* 2. Live Equipment Catalog Grid with Real Device Photos */}
      <section
        id="katalog-pilihan"
        className="space-y-5 rounded-3xl border border-sky-100 bg-white p-6 shadow-[0_14px_34px_-14px_rgba(20,98,216,0.14)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold uppercase tracking-wide text-[#0F4CB8]">
              Katalog Perangkat IoT
            </h2>
            <p className="text-xs text-slate-500">
              {alatData
                ? `Menampilkan ${alatData.items.length} dari ${alatData.pagination.total} perangkat yang cocok dengan filter.`
                : 'Memuat data inventaris langsung dari database...'}
            </p>
          </div>
          <Link
            to="/alat"
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-[#F4F8FF] px-4 py-1.5 text-xs font-bold text-[#1462D8] transition-colors hover:bg-[#1462D8] hover:text-white"
          >
            Lihat Semua Alat
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {alatError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {alatError}
          </div>
        )}

        {isLoadingAlat && !alatData ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-2xl border border-sky-100 bg-sky-50/70"
              />
            ))}
          </div>
        ) : !alatData || alatData.items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-sky-200 bg-[#F8FBFF] px-6 py-10 text-center">
            <p className="text-sm font-bold text-slate-700">Tidak ada perangkat yang cocok</p>
            <p className="mt-1 text-xs text-slate-500">
              Coba ubah kata kunci pencarian atau pilih kategori lain.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveTab('all');
                setSearchInput('');
                setKategoriId('');
              }}
              className="mt-4 rounded-full bg-[#1462D8] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0F4CB8]"
            >
              Reset Pencarian
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {alatData.items.map((alat) => (
              <article
                key={alat.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-[0_8px_22px_-12px_rgba(14,76,178,0.22)] transition-all hover:-translate-y-1 hover:border-sky-300 hover:shadow-[0_16px_32px_-12px_rgba(14,76,178,0.3)]"
              >
                <AlatPhotoThumb alat={alat} />

                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="space-y-1.5">
                    <h3 className="line-clamp-1 text-sm font-bold text-slate-800 group-hover:text-[#1462D8]">
                      {alat.nama}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {alat.lokasi ?? 'Rak Lab IoT'} · {formatVoltase(alat.voltage)}
                    </p>
                  </div>

                  <div className="flex items-end justify-between border-t border-slate-100 pt-3">
                    <div>
                      <p
                        className={cn(
                          'text-base font-extrabold',
                          alat.stokTersedia > 0 ? 'text-[#1462D8]' : 'text-rose-600',
                        )}
                      >
                        {alat.stokTersedia}{' '}
                        <span className="text-xs font-medium text-slate-400">
                          / {alat.stokTotal} unit
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Ganti: {formatRupiah(alat.hargaGanti)}
                      </p>
                    </div>

                    <Link
                      to={`/alat/${alat.id}`}
                      aria-label={`Lihat detail ${alat.nama}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-50 text-sm font-bold text-[#1462D8] transition-colors group-hover:bg-[#1462D8] group-hover:text-white"
                    >
                      →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 3. Blue 4-Column Showcase Band */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F5BD8] via-[#1E7AE8] to-[#56B1FF] p-6 shadow-[0_20px_44px_-16px_rgba(14,76,178,0.45)] sm:p-8">
        <div className="relative z-10 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3 text-white">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-sky-100">
                State Machine &amp; Aturan Lab
              </p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
                ALUR STATUS &amp; HAK PEMINJAMAN
              </h2>
            </div>
            <Link
              to="/kategori"
              className="rounded-full border border-white/40 bg-white/15 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs hover:bg-white/25"
            >
              Lihat Daftar Kategori →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col justify-between rounded-2xl bg-white p-5 text-slate-800 shadow-lg">
              <div className="space-y-3">
                <div className="text-center">
                  <h3 className="text-base font-extrabold text-[#0F4CB8]">Diajukan</h3>
                  <p className="text-xs text-slate-500">Menunggu verifikasi</p>
                  <p className="mt-2 text-2xl font-black text-amber-500">Tahap 1</p>
                </div>
                <ul className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <li>✓ Pilih multi-alat dalam 1 pengajuan</li>
                  <li>✓ Validasi stok &amp; jadwal bentrok</li>
                  <li>✓ Masih dapat diubah atau dibatalkan</li>
                </ul>
              </div>
              <Link
                to="/peminjaman/baru"
                className="mt-5 block rounded-xl border border-sky-200 bg-[#F4F8FF] py-2 text-center text-xs font-bold text-[#1462D8] hover:bg-sky-100"
              >
                Ajukan Sekarang
              </Link>
            </div>

            <div className="relative flex flex-col justify-between rounded-2xl bg-white p-5 text-slate-800 ring-2 ring-white shadow-xl">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#0A3FA0] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                Transaksi Atomik
              </span>
              <div className="space-y-3 pt-1">
                <div className="text-center">
                  <h3 className="text-base font-extrabold text-[#0F4CB8]">Disetujui</h3>
                  <p className="text-xs text-slate-500">Stok dikunci &amp; siap ambil</p>
                  <p className="mt-2 text-2xl font-black text-[#1462D8]">Tahap 2</p>
                </div>
                <ul className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <li>✓ Stok berkurang otomatis &amp; rollback aman</li>
                  <li>✓ Tercatat di AuditLog secara atomik</li>
                  <li>✓ Pengingat otomatis bila lewat tenggat</li>
                </ul>
              </div>
              <Link
                to={user?.role === 'ADMIN' ? '/admin/peminjaman?view=kanban' : '/alat'}
                className="mt-5 block rounded-xl bg-gradient-to-r from-[#1462D8] to-[#2B8EF2] py-2 text-center text-xs font-bold text-white shadow-sm hover:brightness-105"
              >
                {user?.role === 'ADMIN' ? 'Buka Kanban Admin' : 'Cek Ketersediaan'}
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-2xl bg-white p-5 text-slate-800 shadow-lg">
              <div className="space-y-3">
                <div className="text-center">
                  <h3 className="text-base font-extrabold text-[#0F4CB8]">Dikembalikan</h3>
                  <p className="text-xs text-slate-500">Serah terima selesai</p>
                  <p className="mt-2 text-2xl font-black text-emerald-600">Tahap 3</p>
                </div>
                <ul className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <li>✓ Stok alat otomatis bertambah kembali</li>
                  <li>✓ +8 poin Trust Score bila tepat waktu</li>
                  <li>✓ Bukti pengembalian tercatat permanen</li>
                </ul>
              </div>
              <Link
                to="/peminjaman/saya"
                className="mt-5 block rounded-xl border border-sky-200 bg-[#F4F8FF] py-2 text-center text-xs font-bold text-[#1462D8] hover:bg-sky-100"
              >
                Pengajuan Saya
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-2xl bg-white p-5 text-slate-800 shadow-lg">
              <div className="space-y-3">
                <div className="text-center">
                  <h3 className="text-base font-extrabold text-[#0F4CB8]">Auto-Approve</h3>
                  <p className="text-xs text-slate-500">Jalur cepat peminjam tepercaya</p>
                  <p className="mt-2 text-2xl font-black text-[#1462D8]">
                    {myTrust ? `${myTrust.trustScore}/100` : '≥ 80'}
                  </p>
                </div>
                <ul className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <li>✓ Syarat skor ≥ 80 &amp; tanpa telat aktif</li>
                  <li>✓ Maksimal 3 total item bertanda cepat</li>
                  <li>
                    ✓ Tepat waktu:{' '}
                    <strong>{myTrust ? myTrust.rincian.tepatWaktu : 0}×</strong>
                  </li>
                </ul>
              </div>
              <Link
                to={user?.role === 'ADMIN' ? '/admin/trust' : '/alat'}
                className="mt-5 block rounded-xl border border-sky-200 bg-[#F4F8FF] py-2 text-center text-xs font-bold text-[#1462D8] hover:bg-sky-100"
              >
                {user?.role === 'ADMIN' ? 'Kelola Trust Score' : 'Cek Alat Auto-Approve'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 4-Step Horizontal Card Strip */}
      <section className="space-y-4">
        <h2 className="text-center text-base font-extrabold uppercase tracking-wider text-[#0F4CB8]">
          Cara Meminjam Alat
        </h2>
        <div className="grid gap-4 rounded-3xl border border-sky-100 bg-white p-6 shadow-[0_14px_34px_-14px_rgba(20,98,216,0.14)] sm:grid-cols-2 lg:grid-cols-4">
          {HOW_TO_STEPS.map((item, index) => (
            <div key={item.step} className="relative flex items-start gap-3">
              <IotTileIcon kind={item.icon} />
              <div className="min-w-0 pr-2">
                <h3 className="text-xs font-extrabold text-slate-800">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.desc}</p>
              </div>
              {index < HOW_TO_STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-2 top-5 hidden text-sky-300 lg:inline"
                >
                  ⇢
                </span>
              )}
            </div>
          ))}
        </div>
      </section>
    </IotLightShell>
  );
}
