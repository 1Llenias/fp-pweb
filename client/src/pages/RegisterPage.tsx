import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  IotOrigamiBrandMark,
  IotOrigamiHeroScene,
  IotTileIcon,
  type IotTileKind,
} from '@/components/atoms/IotOrigamiArt';
import { useAuth } from '@/context/AuthContext';
import { ApiClientError } from '@/lib/apiClient';

const REGISTER_HIGHLIGHTS: Array<{ icon: IotTileKind; title: string; desc: string }> = [
  {
    icon: 'search',
    title: 'Cari Perangkat Lebih Cepat',
    desc: 'Lihat foto alat, lokasi rak, voltase, dan stok tersedia sebelum mengajukan.',
  },
  {
    icon: 'calendar',
    title: 'Jadwal & Stok Terjamin',
    desc: 'Validasi bentrok jadwal dan pengurangan stok atomik saat disetujui.',
  },
  {
    icon: 'check',
    title: 'Bangun Trust Score Anda',
    desc: 'Mulai dengan skor awal 70 dan naikkan lewat pengembalian tepat waktu.',
  },
];

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await register({ name, email, password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal mendaftar. Coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[#F2F7FD] text-slate-800 lg:grid-cols-[1.15fr_1fr]">
      {/* Left Sky-Blue IoT Lab Showcase Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B53C8] via-[#1C77E6] to-[#56B3FF] p-10 text-white lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
        />

        <IotOrigamiHeroScene
          variant="user"
          className="absolute bottom-0 right-0 h-[55%] w-full max-w-[640px] opacity-95"
        />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <IotOrigamiBrandMark className="h-10 w-10" />
          <div className="leading-tight">
            <span className="block text-sm font-extrabold tracking-wider">IOTLAB ITS</span>
            <span className="block text-xs font-medium text-sky-100/90">
              Peminjaman Alat Lab
            </span>
          </div>
        </div>

        {/* Hero Copy + Feature List */}
        <div className="relative z-10 my-auto max-w-lg space-y-6 py-8">
          <div className="space-y-3">
            <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-xs xl:text-5xl">
              GABUNG IOTLAB
            </h1>
            <p className="font-serif text-lg italic text-sky-100/95">
              Laboratorium IoT · Departemen Teknologi Informasi ITS
            </p>
            <p className="text-sm leading-relaxed text-sky-50/90">
              Buat akun mahasiswa untuk meminjam perangkat praktikum, mengakses pinout &amp; starter
              code, serta melacak riwayat peminjaman Anda.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {REGISTER_HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3.5 rounded-2xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-xs"
              >
                <IotTileIcon kind={item.icon} className="h-10 w-10 rounded-xl shadow-none" />
                <div>
                  <h2 className="text-sm font-bold text-white">{item.title}</h2>
                  <p className="mt-0.5 text-xs text-sky-100/90">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-sky-100/80">
          ET234305 Pemrograman Web · Atomic Design TSX · Express · Prisma · NeonDB
        </p>
      </aside>

      {/* Right Light Form Canvas */}
      <main className="flex flex-col items-center justify-center px-6 py-12 sm:px-10">
        {/* Mobile Brand Banner */}
        <div className="mb-8 flex items-center gap-3 lg:hidden">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0B53C8] to-[#3B9BF8] shadow-md">
            <IotOrigamiBrandMark className="h-7 w-7" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-wide text-[#0F4CB8]">
              IOTLAB ITS
            </span>
            <span className="block text-xs text-slate-500">
              Laboratorium IoT · Departemen Teknologi Informasi ITS
            </span>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md space-y-6 rounded-3xl border border-sky-100 bg-white p-7 shadow-[0_20px_50px_-15px_rgba(15,82,190,0.2)] sm:p-9"
        >
          <div className="space-y-1.5">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0F4CB8]">Daftar Akun</h2>
            <p className="text-sm text-slate-500">
              Buat akun baru untuk mulai mengajukan peminjaman alat laboratorium.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="shrink-0 text-xs font-bold text-rose-600 hover:text-rose-800"
              >
                Tutup
              </button>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label
                htmlFor="name"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
              >
                Nama Lengkap
              </label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Nama lengkap Anda"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FBFF] px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-[#1E7AE8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@iotlab.test"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FBFF] px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-[#1E7AE8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-xs font-semibold text-[#1462D8] hover:text-[#0F4CB8]"
                >
                  {showPassword ? 'Sembunyikan' : 'Tampilkan'}
                </button>
              </div>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FBFF] px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-[#1E7AE8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200"
              />
              <p className="mt-1 text-xs text-slate-400">Minimal 6 karakter.</p>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1462D8] to-[#2B8EF2] px-5 text-sm font-bold text-white shadow-[0_10px_24px_-6px_rgba(20,98,216,0.55)] transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting && (
              <span
                role="status"
                aria-label="Memproses"
                className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
              />
            )}
            {isSubmitting ? 'Mendaftarkan...' : 'Daftar'}
          </button>

          <p className="text-center text-xs text-slate-500">
            Sudah punya akun?{' '}
            <Link to="/login" className="font-bold text-[#1462D8] hover:text-[#0F4CB8]">
              Masuk di sini
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}
