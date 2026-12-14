import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { Alat, KetersediaanAlat, SelectOption } from '@fp-pweb/shared';
import { Badge, Button, Input, Select, Textarea, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, FormField, LoadingState } from '@/components/molecules';
import { AppShell } from '@/components/templates/AppShell';
import { useCart } from '@/context/CartContext';
import { getErrorMessage, getFieldErrors } from '@/lib/formErrors';
import { formatDate, formatVoltase } from '@/lib/format';
import { formatKodePeminjaman } from '@/lib/peminjamanStatus';
import { analyzeCompatibility } from '@/lib/voltageGuard';
import { alatService } from '@/services/alat.service';
import { dropdownService } from '@/services/dropdown.service';
import { peminjamanService } from '@/services/peminjaman.service';

interface FormItemRow {
  alatId: string;
  nama: string;
  stokTersedia: number;
  voltage: number | null;
  jumlah: number;
}

function toDateInputValue(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function defaultTanggal(selisihHari: number): string {
  const d = new Date();
  d.setDate(d.getDate() + selisihHari);
  return toDateInputValue(d);
}

function dateInputToIso(dateStr: string, endOfDay = false): string {
  // Pakai jam 08:00 lokal untuk pinjam (atau 17:00 untuk kembali) agar konsisten dengan seed
  const waktu = endOfDay ? 'T17:00:00' : 'T08:00:00';
  const parsed = new Date(`${dateStr}${waktu}`);
  return Number.isNaN(parsed.getTime()) ? dateStr : parsed.toISOString();
}

export function PengajuanFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const cart = useCart();

  const [alatOptions, setAlatOptions] = useState<SelectOption[]>([]);
  const [alatMap, setAlatMap] = useState<Map<string, Alat>>(new Map());
  const [selectedAlatId, setSelectedAlatId] = useState('');
  const [selectedJumlah, setSelectedJumlah] = useState(1);

  const [tanggalPinjam, setTanggalPinjam] = useState(() => defaultTanggal(1));
  const [tanggalKembali, setTanggalKembali] = useState(() => defaultTanggal(8));
  const [keperluan, setKeperluan] = useState('');
  const [editItems, setEditItems] = useState<FormItemRow[]>([]);
  const [editKode, setEditKode] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // State P1 Booking Calendar: cek ketersediaan jadwal real-time
  const [availability, setAvailability] = useState<KetersediaanAlat[]>([]);
  const [isCheckingSchedule, setIsCheckingSchedule] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  // Muat pilihan alat dari endpoint dropdown backend + detail stok alat
  // Jika mode edit, muat juga data pengajuan yang akan diubah
  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);

    const loadMaster = Promise.all([
      dropdownService.alat({ tersedia: true }),
      alatService.list({ limit: 100 }),
      isEdit && id ? peminjamanService.get(id) : Promise.resolve(null),
    ]);

    loadMaster
      .then(([options, alatPage, existing]) => {
        if (!active) return;

        const map = new Map<string, Alat>(alatPage.items.map((a) => [a.id, a]));
        setAlatOptions(options);
        setAlatMap(map);

        if (isEdit && existing) {
          if (existing.status !== 'DIAJUKAN') {
            setLoadError(`Pengajuan berstatus ${existing.status} tidak dapat diubah.`);
            return;
          }
          setEditKode(formatKodePeminjaman(existing));
          setTanggalPinjam(toDateInputValue(new Date(existing.tanggalPinjam)));
          setTanggalKembali(toDateInputValue(new Date(existing.tanggalKembali)));
          setKeperluan(existing.keperluan ?? '');
          setEditItems(
            existing.detail.map((d) => {
              const info = map.get(d.alatId);
              return {
                alatId: d.alatId,
                nama: d.alat?.nama ?? info?.nama ?? 'Alat',
                stokTersedia: info?.stokTersedia ?? d.jumlah,
                voltage: info?.voltage ?? null,
                jumlah: d.jumlah,
              };
            }),
          );
        }
      })
      .catch((err: unknown) => {
        if (active) setLoadError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit]);

  // Pada mode buat baru, daftar item bersumber langsung dari CartContext
  const activeItems: FormItemRow[] = useMemo(() => {
    if (isEdit) return editItems;
    return cart.items.map((item) => {
      const latest = alatMap.get(item.alatId);
      return {
        alatId: item.alatId,
        nama: latest?.nama ?? item.nama,
        stokTersedia: latest?.stokTersedia ?? item.stokTersedia,
        voltage: latest?.voltage ?? item.voltage ?? null,
        jumlah: item.jumlah,
      };
    });
  }, [isEdit, editItems, cart.items, alatMap]);

  // P1: Smart Compatibility & Voltage Guard
  const compatibilityWarnings = useMemo(
    () => analyzeCompatibility(activeItems, alatMap.values()),
    [activeItems, alatMap],
  );

  // P1: Booking Calendar — cek ketersediaan & jadwal bentrok otomatis saat alat/tanggal berubah
  const activeAlatIdsKey = useMemo(
    () => activeItems.map((i) => i.alatId).join(','),
    [activeItems],
  );

  useEffect(() => {
    if (!activeAlatIdsKey || !tanggalPinjam || !tanggalKembali) {
      setAvailability([]);
      setScheduleError(null);
      return undefined;
    }

    if (tanggalKembali < tanggalPinjam) {
      setAvailability([]);
      setScheduleError('Tanggal kembali tidak boleh sebelum tanggal pinjam.');
      return undefined;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      setIsCheckingSchedule(true);
      setScheduleError(null);

      peminjamanService
        .cekKetersediaan({
          alatIds: activeAlatIdsKey.split(','),
          tanggalPinjam: dateInputToIso(tanggalPinjam, false),
          tanggalKembali: dateInputToIso(tanggalKembali, true),
          ...(isEdit && id ? { excludePeminjamanId: id } : {}),
        })
        .then((res) => {
          if (active) setAvailability(res);
        })
        .catch((err: unknown) => {
          if (active) {
            setAvailability([]);
            setScheduleError(getErrorMessage(err));
          }
        })
        .finally(() => {
          if (active) setIsCheckingSchedule(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activeAlatIdsKey, tanggalPinjam, tanggalKembali, isEdit, id]);

  const availabilityById = useMemo(
    () => new Map(availability.map((a) => [a.alatId, a])),
    [availability],
  );

  const hasScheduleConflict = useMemo(
    () =>
      activeItems.some((item) => {
        const info = availabilityById.get(item.alatId);
        return Boolean(info && item.jumlah > info.sisaUntukRentang);
      }),
    [activeItems, availabilityById],
  );

  // Opsi dropdown alat yang belum masuk daftar (cegah duplikat sejak di UI)
  const availableOptions = useMemo(() => {
    const usedIds = new Set(activeItems.map((item) => item.alatId));
    return alatOptions.filter((opt) => !usedIds.has(opt.value));
  }, [alatOptions, activeItems]);

  function tambahAlatKeDaftar(alat: Alat, qty = 1) {
    const jumlahValid = Math.max(1, Math.floor(qty));
    if (isEdit) {
      setEditItems((prev) => {
        if (prev.some((row) => row.alatId === alat.id)) return prev;
        return [
          ...prev,
          {
            alatId: alat.id,
            nama: alat.nama,
            stokTersedia: alat.stokTersedia,
            voltage: alat.voltage,
            jumlah: jumlahValid,
          },
        ];
      });
    } else {
      cart.addItem(alat, jumlahValid);
    }
  }

  function handleTambahItem() {
    if (!selectedAlatId) return;
    const alat = alatMap.get(selectedAlatId);
    const opt = alatOptions.find((o) => o.value === selectedAlatId);
    const qty = Math.max(1, Math.floor(selectedJumlah || 1));

    if (alat) {
      tambahAlatKeDaftar(alat, qty);
    } else if (opt) {
      if (isEdit) {
        setEditItems((prev) => {
          if (prev.some((row) => row.alatId === opt.value)) return prev;
          return [
            ...prev,
            { alatId: opt.value, nama: opt.label, stokTersedia: qty, voltage: null, jumlah: qty },
          ];
        });
      } else {
        cart.addItem(
          { id: opt.value, nama: opt.label, stokTersedia: qty, voltage: null, kategori: null },
          qty,
        );
      }
    }

    setSelectedAlatId('');
    setSelectedJumlah(1);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.items;
      return next;
    });
  }

  function handleUbahJumlah(alatId: string, jumlahBaru: number) {
    const qty = Math.max(1, Math.floor(jumlahBaru || 1));
    if (isEdit) {
      setEditItems((prev) =>
        prev.map((row) => (row.alatId === alatId ? { ...row, jumlah: qty } : row)),
      );
    } else {
      cart.updateQuantity(alatId, qty);
    }
  }

  function handleHapusItem(alatId: string) {
    if (isEdit) {
      setEditItems((prev) => prev.filter((row) => row.alatId !== alatId));
    } else {
      cart.removeItem(alatId);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    if (activeItems.length === 0) {
      setFieldErrors({ items: 'Minimal pilih 1 alat sebelum mengajukan peminjaman.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        tanggalPinjam: dateInputToIso(tanggalPinjam, false),
        tanggalKembali: dateInputToIso(tanggalKembali, true),
        keperluan: keperluan.trim() || null,
        items: activeItems.map((item) => ({
          alatId: item.alatId,
          jumlah: item.jumlah,
        })),
      };

      if (isEdit && id) {
        const updated = await peminjamanService.update(id, payload);
        navigate(`/peminjaman/${updated.id}`, {
          replace: true,
          state: { flash: 'Pengajuan peminjaman berhasil diperbarui.' },
        });
      } else {
        const created = await peminjamanService.create(payload);
        cart.clearCart();
        navigate(`/peminjaman/${created.id}`, {
          replace: true,
          state: {
            flash:
              created.status === 'DISETUJUI'
                ? 'Pengajuan Anda langsung Auto-Approve (Disetujui otomatis)! Trust Score dan seluruh komponen memenuhi syarat.'
                : 'Pengajuan peminjaman berhasil dikirim dan menunggu persetujuan admin.',
          },
        });
      }
    } catch (err: unknown) {
      setSubmitError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  const totalUnit = activeItems.reduce((sum, item) => sum + item.jumlah, 0);

  return (
    <AppShell>
      {isLoading ? (
        <LoadingState label={isEdit ? 'Memuat data pengajuan...' : 'Memuat daftar alat...'} />
      ) : loadError ? (
        <ErrorBanner
          message={loadError}
          action={
            <Button size="sm" variant="secondary" onClick={() => navigate('/peminjaman/saya')}>
              Kembali ke Pengajuan Saya
            </Button>
          }
        />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <Typography variant="h2">
                {isEdit ? `Ubah Pengajuan ${editKode ?? ''}` : 'Keranjang & Form Pengajuan'}
              </Typography>
              <Typography variant="muted">
                {isEdit
                  ? 'Perbarui jadwal, keperluan, atau daftar alat selama status masih Diajukan.'
                  : 'Tambahkan beberapa alat IoT dengan jumlah berbeda, cek kompatibilitas voltase & jadwal, lalu kirim pengajuan.'}
              </Typography>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate(isEdit && id ? `/peminjaman/${id}` : '/peminjaman/saya')}
            >
              Kembali
            </Button>
          </div>

          {submitError && <ErrorBanner message={submitError} />}

          {/* Bagian 1: Pemilih Alat (Dropdown dari backend) */}
          <section className="space-y-4 rounded-xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Typography variant="h3">1. Daftar Alat yang Diajukan</Typography>
              <Badge tone="neutral">
                {activeItems.length} jenis · {totalUnit} unit
              </Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_110px_auto] sm:items-end">
              <FormField label="Pilih Alat Tersedia" htmlFor="pilih-alat">
                <Select
                  id="pilih-alat"
                  value={selectedAlatId}
                  onChange={(e) => setSelectedAlatId(e.target.value)}
                >
                  <option value="">-- Pilih alat dari katalog --</option>
                  {availableOptions.map((opt) => {
                    const info = alatMap.get(opt.value);
                    const voltText = info?.voltage ? ` · ${formatVoltase(info.voltage)}` : '';
                    const stokText = info ? ` (stok: ${info.stokTersedia}${voltText})` : '';
                    return (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                        {stokText}
                      </option>
                    );
                  })}
                </Select>
              </FormField>

              <FormField label="Jumlah" htmlFor="jumlah-alat">
                <Input
                  id="jumlah-alat"
                  type="number"
                  min={1}
                  max={alatMap.get(selectedAlatId)?.stokTersedia ?? 100}
                  value={selectedJumlah}
                  onChange={(e) => setSelectedJumlah(Math.max(1, Number(e.target.value) || 1))}
                />
              </FormField>

              <Button
                type="button"
                variant="secondary"
                disabled={!selectedAlatId}
                onClick={handleTambahItem}
              >
                + Tambah
              </Button>
            </div>

            {fieldErrors.items && (
              <Typography variant="caption" as="p" className="text-rose-600">
                {fieldErrors.items}
              </Typography>
            )}

            {activeItems.length === 0 ? (
              <EmptyState
                title="Keranjang masih kosong"
                description="Pilih alat dari dropdown di atas atau tambahkan dari halaman Katalog Alat."
                action={
                  <Button size="sm" variant="secondary" onClick={() => navigate('/alat')}>
                    Buka Katalog Alat
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-slate-100 rounded-lg border border-sky-100 bg-[#F8FBFF]">
                {activeItems.map((item, idx) => {
                  const errAlat = fieldErrors[`items.${idx}.alatId`];
                  const errJumlah = fieldErrors[`items.${idx}.jumlah`];

                  return (
                    <div key={item.alatId} className="space-y-1.5 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-slate-800">{item.nama}</span>
                            {item.voltage !== null && (
                              <Badge tone="neutral">{formatVoltase(item.voltage)}</Badge>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            Stok tersedia saat ini: {item.stokTersedia} unit
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={item.jumlah <= 1}
                            onClick={() => handleUbahJumlah(item.alatId, item.jumlah - 1)}
                          >
                            -
                          </Button>
                          <Input
                            type="number"
                            min={1}
                            value={item.jumlah}
                            onChange={(e) =>
                              handleUbahJumlah(item.alatId, Number(e.target.value) || 1)
                            }
                            className="h-8 w-16 text-center"
                            hasError={Boolean(errJumlah)}
                            aria-label={`Jumlah ${item.nama}`}
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => handleUbahJumlah(item.alatId, item.jumlah + 1)}
                          >
                            +
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="danger"
                            onClick={() => handleHapusItem(item.alatId)}
                          >
                            Hapus
                          </Button>
                        </div>
                      </div>

                      {errAlat && (
                        <Typography variant="caption" as="p" className="text-rose-600">
                          {errAlat}
                        </Typography>
                      )}
                      {errJumlah && (
                        <Typography variant="caption" as="p" className="text-rose-600">
                          {errJumlah}
                        </Typography>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* P1: Smart Compatibility & Voltage Guard */}
            {activeItems.length > 0 && (
              <div className="space-y-2">
                {compatibilityWarnings.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700">
                    <Badge tone="success">Voltage Guard</Badge>
                    <span>Kompatibilitas voltase & komponen di keranjang aman.</span>
                  </div>
                ) : (
                  compatibilityWarnings.map((warn) => (
                    <div
                      key={warn.id}
                      className={
                        warn.severity === 'warning'
                          ? 'space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900'
                          : 'space-y-2 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-sm text-sky-900'
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold">{warn.title}</div>
                        <Badge tone={warn.severity === 'warning' ? 'warning' : 'neutral'}>
                          Voltage Guard
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed opacity-90">{warn.message}</p>
                      {warn.recommendedAlat && (
                        <div>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => tambahAlatKeDaftar(warn.recommendedAlat!, 1)}
                          >
                            + Tambah {warn.recommendedAlat.nama} (stok:{' '}
                            {warn.recommendedAlat.stokTersedia})
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </section>

          {/* Bagian 2: Jadwal, Booking Calendar & Keperluan */}
          <section className="space-y-4 rounded-xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Typography variant="h3">2. Jadwal, Ketersediaan & Keperluan</Typography>
              {isCheckingSchedule && (
                <Typography variant="caption" as="span">
                  Memeriksa jadwal bentrok...
                </Typography>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Tanggal Pinjam"
                htmlFor="tanggal-pinjam"
                error={fieldErrors.tanggalPinjam}
              >
                <Input
                  id="tanggal-pinjam"
                  type="date"
                  value={tanggalPinjam}
                  onChange={(e) => setTanggalPinjam(e.target.value)}
                  hasError={Boolean(fieldErrors.tanggalPinjam)}
                  required
                />
              </FormField>

              <FormField
                label="Tanggal Kembali"
                htmlFor="tanggal-kembali"
                error={fieldErrors.tanggalKembali}
              >
                <Input
                  id="tanggal-kembali"
                  type="date"
                  value={tanggalKembali}
                  onChange={(e) => setTanggalKembali(e.target.value)}
                  hasError={Boolean(fieldErrors.tanggalKembali)}
                  required
                />
              </FormField>
            </div>

            {/* P1: Booking Calendar — Ringkasan ketersediaan & jadwal terpakai */}
            {activeItems.length > 0 && (
              <div className="space-y-2.5 rounded-lg border border-sky-100 bg-[#F8FBFF] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Booking Calendar · Cek Bentrok Jadwal
                  </div>
                  {!isCheckingSchedule && availability.length > 0 && (
                    <Badge tone={hasScheduleConflict ? 'danger' : 'success'}>
                      {hasScheduleConflict ? 'Ada Jadwal Bentrok' : 'Jadwal Tersedia'}
                    </Badge>
                  )}
                </div>

                {scheduleError ? (
                  <p className="text-xs text-rose-600">{scheduleError}</p>
                ) : availability.length === 0 && !isCheckingSchedule ? (
                  <p className="text-xs text-slate-500">
                    Pilih tanggal pinjam dan kembali untuk melihat ketersediaan jadwal.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {activeItems.map((item) => {
                      const info = availabilityById.get(item.alatId);
                      if (!info) return null;
                      const bentrok = item.jumlah > info.sisaUntukRentang;

                      return (
                        <div key={item.alatId} className="space-y-1.5 py-2.5 first:pt-0 last:pb-0">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-slate-700">{info.nama}</span>
                            <span className={bentrok ? 'font-semibold text-rose-600' : 'text-emerald-700'}>
                              {bentrok
                                ? `Bentrok! Diminta ${item.jumlah}, sisa jadwal ${info.sisaUntukRentang} dari ${info.stokTotal} unit`
                                : `Tersedia (sisa jadwal ${info.sisaUntukRentang} dari ${info.stokTotal} unit)`}
                            </span>
                          </div>

                          {info.jadwalBentrok.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {info.jadwalBentrok.map((slot) => (
                                <span
                                  key={slot.peminjamanId}
                                  className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600"
                                >
                                  Terpesan {slot.jumlah} unit: {formatDate(slot.tanggalPinjam)} –{' '}
                                  {formatDate(slot.tanggalKembali)} ({slot.status})
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <FormField
              label="Keperluan (opsional)"
              htmlFor="keperluan"
              hint="Contoh: Proyek monitoring suhu ruangan / Praktikum IoT minggu 15"
              error={fieldErrors.keperluan}
            >
              <Textarea
                id="keperluan"
                rows={3}
                maxLength={500}
                value={keperluan}
                onChange={(e) => setKeperluan(e.target.value)}
                placeholder="Tuliskan tujuan peminjaman alat..."
                hasError={Boolean(fieldErrors.keperluan)}
              />
            </FormField>
          </section>

          {/* Tombol Submit */}
          <div className="flex flex-wrap items-center justify-end gap-3">
            {!isEdit && activeItems.length > 0 && (
              <Button type="button" variant="ghost" onClick={cart.clearCart}>
                Kosongkan Keranjang
              </Button>
            )}
            <Button
              type="submit"
              isLoading={isSubmitting}
              disabled={activeItems.length === 0 || hasScheduleConflict}
            >
              {isEdit ? 'Simpan Perubahan' : 'Kirim Pengajuan Peminjaman'}
            </Button>
          </div>
        </form>
      )}
    </AppShell>
  );
}
