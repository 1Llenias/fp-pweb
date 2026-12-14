import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { DashboardRingkasan } from '@fp-pweb/shared';
import {
  STATUS_PEMINJAMAN_LABEL,
  STATUS_UNIT_LABEL,
  StatusPeminjaman,
  StatusUnit,
} from '@fp-pweb/shared';
import { IotTileIcon, type IotTileKind } from '@/components/atoms/IotOrigamiArt';
import { IotLightShell } from '@/components/templates/IotLightShell';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/formErrors';
import { dashboardService } from '@/services/dashboard.service';

const POLL_INTERVAL_MS = 15_000;

function formatWaktu(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('id-ID', { hour12: false });
  } catch {
    return iso;
  }
}

function persen(bagian: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((bagian / total) * 100);
}

const ADMIN_TABS: Array<{ to: string; label: string; active?: boolean }> = [
  { to: '/admin', label: 'Ringkasan', active: true },
  { to: '/admin/peminjaman?view=kanban', label: 'Kanban Pengajuan' },
  { to: '/admin/audit', label: 'Audit Log' },
  { to: '/admin/trust', label: 'Trust Score' },
  { to: '/admin/reminder', label: 'Reminder' },
];

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardRingkasan | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    if (mode === 'refresh') setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      setData(await dashboardService.ringkasan());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (mode === 'refresh') setIsRefreshing(false);
      else setIsLoading(false);
    }
  }, []);

  // Muat pertama kali, lalu auto-refresh berkala (useEffect + setInterval).
  useEffect(() => {
    void load('initial');
    const timer = window.setInterval(() => void load('refresh'), POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const totalUnits = data
    ? Object.values(data.unitPerStatus).reduce((sum, count) => sum + count, 0)
    : 0;

  const maxKategoriCount = data
    ? Math.max(1, ...data.alatPerKategori.map((row) => row.jumlahAlat))
    : 1;

  const heroContent = (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-xs sm:text-5xl">
        DASHBOARD ADMIN
      </h1>

      <p className="font-serif text-lg italic text-sky-100/95">
        Laboratorium IoT · Departemen Teknologi Informasi ITS
      </p>

      <p className="max-w-lg text-sm leading-relaxed text-sky-50/90">
        Halo, <strong className="font-semibold text-white">{user?.name ?? 'Admin'}</strong> —
        seluruh metrik dihitung langsung dari agregat database (auto-refresh{' '}
        {POLL_INTERVAL_MS / 1000} detik
        {data ? ` · diperbarui ${formatWaktu(data.generatedAt)}` : ''}).
      </p>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Link
          to="/admin/peminjaman?view=kanban"
          className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#1462D8] shadow-[0_10px_25px_-6px_rgba(9,45,112,0.45)] transition-transform hover:-translate-y-0.5 hover:bg-sky-50"
        >
          Buka Kanban Pengajuan
          <span aria-hidden="true">→</span>
        </Link>
        <button
          type="button"
          disabled={isRefreshing}
          onClick={() => void load('refresh')}
          className="inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/15 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/25 disabled:opacity-60"
        >
          {isRefreshing ? 'Memperbarui...' : 'Muat Ulang Data'}
        </button>
      </div>
    </div>
  );

  const floatingKpiBar = (
    <div className="space-y-0">
      <div className="flex flex-wrap items-end gap-1.5 pl-3">
        {ADMIN_TABS.map((tab) =>
          tab.active ? (
            <span
              key={tab.to}
              className="rounded-t-xl bg-white px-4 py-2 text-xs font-bold text-[#1462D8] shadow-[0_-4px_12px_rgba(14,76,178,0.12)] sm:text-sm"
            >
              {tab.label}
            </span>
          ) : (
            <Link
              key={tab.to}
              to={tab.to}
              className="rounded-t-xl bg-white/75 px-4 py-2 text-xs font-semibold text-slate-600 backdrop-blur-xs transition-colors hover:bg-white hover:text-[#1462D8] sm:text-sm"
            >
              {tab.label}
            </Link>
          ),
        )}
      </div>

      <div className="grid gap-4 rounded-2xl rounded-tl-none border border-sky-100 bg-white p-5 shadow-[0_16px_38px_-12px_rgba(15,82,190,0.22)] sm:grid-cols-3">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-4 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4">
          <IotTileIcon kind="clipboard" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Peminjaman
            </p>
            <p className="text-3xl font-black text-[#0F4CB8]">{data ? data.totalPeminjaman : '—'}</p>
            <Link
              to="/admin/peminjaman"
              className="text-xs font-semibold text-[#1E7AE8] hover:underline"
            >
              Lihat semua pengajuan →
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4 border-b border-slate-100 pb-4 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4">
          <IotTileIcon kind="cpu" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Alat
            </p>
            <p className="text-3xl font-black text-[#0F4CB8]">{data ? data.totalAlat : '—'}</p>
            <Link to="/alat" className="text-xs font-semibold text-[#1E7AE8] hover:underline">
              Kelola katalog alat →
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <IotTileIcon kind="box" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Kategori
            </p>
            <p className="text-3xl font-black text-[#0F4CB8]">{data ? data.totalKategori : '—'}</p>
            <Link to="/kategori" className="text-xs font-semibold text-[#1E7AE8] hover:underline">
              Kelola kategori →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  const footerBand = (
    <div className="bg-gradient-to-r from-[#0E59D3] via-[#1C77E6] to-[#3B9BF8] text-white">
      <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-6 py-7 lg:px-10">
        <div className="space-y-1">
          <p className="text-sm font-extrabold tracking-wide">Aksi Cepat Operasional Admin</p>
          <p className="text-xs text-sky-100">
            Semua perubahan status &amp; stok tercatat otomatis di Audit Trail.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/peminjaman?view=kanban"
            className="rounded-full bg-white px-4 py-2 text-xs font-bold text-[#1462D8] shadow-sm hover:bg-sky-50"
          >
            Kanban Board
          </Link>
          <Link
            to="/admin/audit"
            className="rounded-full border border-white/40 bg-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25"
          >
            Audit Trail
          </Link>
          <Link
            to="/admin/trust"
            className="rounded-full border border-white/40 bg-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25"
          >
            Trust Score
          </Link>
          <Link
            to="/admin/reminder"
            className="rounded-full border border-white/40 bg-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25"
          >
            Overdue Reminder
          </Link>
        </div>
      </div>
    </div>
  );

  const statusCards: Array<{
    key: StatusPeminjaman;
    label: string;
    subtitle: string;
    accent: string;
    highlight?: boolean;
    ctaLabel: string;
    ctaTo: string;
  }> = [
    {
      key: StatusPeminjaman.DIAJUKAN,
      label: STATUS_PEMINJAMAN_LABEL.DIAJUKAN,
      subtitle: 'Menunggu persetujuan',
      accent: 'text-amber-500',
      highlight: true,
      ctaLabel: 'Proses di Kanban',
      ctaTo: '/admin/peminjaman?view=kanban',
    },
    {
      key: StatusPeminjaman.DISETUJUI,
      label: STATUS_PEMINJAMAN_LABEL.DISETUJUI,
      subtitle: 'Sedang dipinjam user',
      accent: 'text-[#1462D8]',
      ctaLabel: 'Catat Pengembalian',
      ctaTo: '/admin/peminjaman?view=kanban',
    },
    {
      key: StatusPeminjaman.DIKEMBALIKAN,
      label: STATUS_PEMINJAMAN_LABEL.DIKEMBALIKAN,
      subtitle: 'Stok telah kembali',
      accent: 'text-emerald-600',
      ctaLabel: 'Lihat Riwayat',
      ctaTo: '/admin/peminjaman',
    },
    {
      key: StatusPeminjaman.DITOLAK,
      label: STATUS_PEMINJAMAN_LABEL.DITOLAK,
      subtitle: 'Tidak disetujui admin',
      accent: 'text-rose-600',
      ctaLabel: 'Cek Audit Log',
      ctaTo: '/admin/audit',
    },
  ];

  const unitCards: Array<{
    key: StatusUnit;
    label: string;
    icon: IotTileKind;
    barColor: string;
    textColor: string;
  }> = [
    {
      key: StatusUnit.READY,
      label: STATUS_UNIT_LABEL.READY,
      icon: 'check',
      barColor: 'bg-emerald-500',
      textColor: 'text-emerald-600',
    },
    {
      key: StatusUnit.DIPINJAM,
      label: STATUS_UNIT_LABEL.DIPINJAM,
      icon: 'clock',
      barColor: 'bg-amber-500',
      textColor: 'text-amber-600',
    },
    {
      key: StatusUnit.MAINTENANCE,
      label: STATUS_UNIT_LABEL.MAINTENANCE,
      icon: 'shield',
      barColor: 'bg-sky-500',
      textColor: 'text-sky-600',
    },
    {
      key: StatusUnit.RUSAK,
      label: STATUS_UNIT_LABEL.RUSAK,
      icon: 'chart',
      barColor: 'bg-rose-500',
      textColor: 'text-rose-600',
    },
  ];

  return (
    <IotLightShell
      heroVariant="admin"
      heroContent={heroContent}
      floatingOverlap={floatingKpiBar}
      footerBand={footerBand}
    >
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load('refresh')}
            className="rounded-full bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {isLoading && !data ? (
        <div className="space-y-6">
          <div className="h-56 animate-pulse rounded-3xl bg-sky-100/80" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        </div>
      ) : !data ? (
        <div className="rounded-3xl border border-dashed border-sky-200 bg-white px-6 py-12 text-center">
          <p className="text-base font-bold text-slate-800">Belum ada data</p>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan akan muncul setelah ada data peminjaman, alat, dan kategori.
          </p>
        </div>
      ) : (
        <div className={cn('space-y-10 transition-opacity', isRefreshing && 'opacity-70')}>
          {/* 1. Blue 4-Column Showcase Band: Peminjaman per Status */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F5BD8] via-[#1E7AE8] to-[#56B1FF] p-6 shadow-[0_20px_44px_-16px_rgba(14,76,178,0.45)] sm:p-8">
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3 text-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-sky-100">
                    Agregat Transaksi Real-Time
                  </p>
                  <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
                    PEMINJAMAN PER STATUS
                  </h2>
                </div>
                <span className="rounded-full border border-white/30 bg-white/15 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                  Total: {data.totalPeminjaman} pengajuan
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {statusCards.map((card) => {
                  const count = data.peminjamanPerStatus[card.key];
                  const share = persen(count, data.totalPeminjaman);
                  const showActionBadge = card.highlight && count > 0;
                  return (
                    <div
                      key={card.key}
                      className={cn(
                        'relative flex flex-col justify-between rounded-2xl bg-white p-5 text-slate-800 shadow-lg',
                        showActionBadge && 'ring-2 ring-white shadow-xl',
                      )}
                    >
                      {showActionBadge && (
                        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#0A3FA0] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                          Perlu Diproses
                        </span>
                      )}

                      <div className="space-y-2 text-center">
                        <h3 className="text-sm font-extrabold text-[#0F4CB8]">{card.label}</h3>
                        <p className="text-xs text-slate-500">{card.subtitle}</p>
                        <p className={cn('pt-1 text-4xl font-black', card.accent)}>{count}</p>
                        <p className="text-[11px] font-semibold text-slate-400">
                          {share}% dari total pengajuan
                        </p>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#1462D8] to-[#56B1FF]"
                            style={{ width: `${share}%` }}
                          />
                        </div>
                      </div>

                      <Link
                        to={card.ctaTo}
                        className={cn(
                          'mt-5 block rounded-xl py-2 text-center text-xs font-bold transition-all',
                          showActionBadge
                            ? 'bg-gradient-to-r from-[#1462D8] to-[#2B8EF2] text-white shadow-sm hover:brightness-105'
                            : 'border border-sky-200 bg-[#F4F8FF] text-[#1462D8] hover:bg-sky-100',
                        )}
                      >
                        {card.ctaLabel}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. 4-Card Status Unit Alat */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold uppercase tracking-wider text-[#0F4CB8]">
                Status Unit Alat
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                Total unit terlacak: {totalUnits}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {unitCards.map((card) => {
                const count = data.unitPerStatus[card.key];
                const share = persen(count, totalUnits);
                return (
                  <div
                    key={card.key}
                    className="space-y-3 rounded-2xl border border-sky-100 bg-white p-4 shadow-[0_10px_26px_-14px_rgba(20,98,216,0.18)]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <IotTileIcon kind={card.icon} />
                      <div className="text-right">
                        <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                        <p className={cn('text-2xl font-black', card.textColor)}>{count}</p>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Rasio kondisi</span>
                        <span className="font-semibold text-slate-600">{share}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={cn('h-full rounded-full', card.barColor)}
                          style={{ width: `${share}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. Elevated White Table Card: Alat per Kategori */}
          <section className="space-y-4 rounded-3xl border border-sky-100 bg-white p-6 shadow-[0_14px_34px_-14px_rgba(20,98,216,0.14)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold uppercase tracking-wider text-[#0F4CB8]">
                  Distribusi Alat per Kategori
                </h2>
                <p className="text-xs text-slate-500">
                  Proporsi inventaris di setiap kategori perangkat laboratorium.
                </p>
              </div>
              <Link
                to="/kategori"
                className="rounded-full border border-sky-200 bg-[#F4F8FF] px-4 py-1.5 text-xs font-bold text-[#1462D8] transition-colors hover:bg-[#1462D8] hover:text-white"
              >
                Kelola Kategori →
              </Link>
            </div>

            {data.alatPerKategori.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-sky-200 bg-[#F8FBFF] px-6 py-8 text-center text-sm text-slate-500">
                Belum ada kategori. Tambahkan kategori dan alat terlebih dahulu.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-sky-100">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F4F8FF] text-xs font-bold uppercase tracking-wider text-[#0F4CB8]">
                    <tr>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3">Distribusi</th>
                      <th className="px-4 py-3 text-right">Jumlah Alat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.alatPerKategori.map((row) => {
                      const barPct = Math.round((row.jumlahAlat / maxKategoriCount) * 100);
                      return (
                        <tr
                          key={row.kategoriId}
                          className="bg-white transition-colors hover:bg-[#F8FBFF]"
                        >
                          <td className="px-4 py-3 font-semibold text-slate-800">{row.nama}</td>
                          <td className="px-4 py-3">
                            <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-sky-100">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#1462D8] to-[#56B1FF]"
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-[#1462D8]">
                            {row.jumlahAlat}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </IotLightShell>
  );
}
