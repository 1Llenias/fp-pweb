import { useState, type DragEvent, type FormEvent } from 'react';
import { STATUS_PEMINJAMAN_LABEL, type Peminjaman, type StatusPeminjaman } from '@fp-pweb/shared';
import { Badge, Button, Textarea, Typography } from '@/components/atoms';
import { ErrorBanner, FormField, KanbanLoanCard } from '@/components/molecules';
import { cn } from '@/lib/cn';
import { getErrorMessage, getFieldErrors } from '@/lib/formErrors';
import {
  formatKodePeminjaman,
  getTransitionAction,
  KANBAN_COLUMNS,
} from '@/lib/peminjamanStatus';
import { peminjamanService } from '@/services/peminjaman.service';
import type { PeminjamanAction } from '@/types/peminjaman.types';

export interface PeminjamanKanbanBoardProps {
  items: Peminjaman[];
  totalCount: number;
  onTransitionSuccess: () => void;
}

const COLUMN_ACCENT: Record<StatusPeminjaman, string> = {
  DIAJUKAN: 'border-t-amber-400/70',
  DISETUJUI: 'border-t-emerald-400/70',
  DIKEMBALIKAN: 'border-t-slate-400/70',
  DITOLAK: 'border-t-rose-400/70',
};

const DROP_ACTIVE_RING: Record<StatusPeminjaman, string> = {
  DIAJUKAN: 'border-amber-400/70 bg-amber-500/5 ring-2 ring-amber-400/30',
  DISETUJUI: 'border-emerald-400/70 bg-emerald-500/5 ring-2 ring-emerald-400/30',
  DIKEMBALIKAN: 'border-indigo-400/70 bg-indigo-500/5 ring-2 ring-indigo-400/30',
  DITOLAK: 'border-rose-400/70 bg-rose-500/5 ring-2 ring-rose-400/30',
};

export function PeminjamanKanbanBoard({
  items,
  totalCount,
  onTransitionSuccess,
}: PeminjamanKanbanBoardProps) {
  const [draggingItem, setDraggingItem] = useState<Peminjaman | null>(null);
  const [hoveredStatus, setHoveredStatus] = useState<StatusPeminjaman | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modal penolakan saat kartu digeser ke kolom DITOLAK atau tombol Tolak diklik.
  const [rejectTarget, setRejectTarget] = useState<Peminjaman | null>(null);
  const [alasanTolak, setAlasanTolak] = useState('');
  const [alasanError, setAlasanError] = useState<string | undefined>(undefined);

  async function executeTransition(item: Peminjaman, action: PeminjamanAction) {
    if (busyId) return;

    if (action === 'tolak') {
      setErrorMessage(null);
      setRejectTarget(item);
      setAlasanTolak('');
      setAlasanError(undefined);
      return;
    }

    setBusyId(item.id);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const kode = formatKodePeminjaman(item);
      if (action === 'setujui') {
        await peminjamanService.setujui(item.id);
        setSuccessMessage(
          `Pengajuan ${kode} berhasil disetujui. Stok alat dan audit log diperbarui dalam satu transaksi.`,
        );
      } else if (action === 'kembalikan') {
        await peminjamanService.kembalikan(item.id);
        setSuccessMessage(
          `Pengembalian ${kode} berhasil dicatat. Stok alat dikembalikan dan trust score diperbarui.`,
        );
      }
      onTransitionSuccess();
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rejectTarget || busyId) return;

    const trimmed = alasanTolak.trim();
    if (trimmed.length < 5) {
      setAlasanError('Alasan penolakan minimal 5 karakter');
      return;
    }

    setBusyId(rejectTarget.id);
    setAlasanError(undefined);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const kode = formatKodePeminjaman(rejectTarget);
      await peminjamanService.tolak(rejectTarget.id, { alasanTolak: trimmed });
      setRejectTarget(null);
      setAlasanTolak('');
      setSuccessMessage(`Pengajuan ${kode} berhasil ditolak dan dicatat ke audit log.`);
      onTransitionSuccess();
    } catch (err: unknown) {
      const fieldErrors = getFieldErrors(err);
      if (fieldErrors.alasanTolak) {
        setAlasanError(fieldErrors.alasanTolak);
      } else {
        setErrorMessage(getErrorMessage(err));
        setRejectTarget(null);
      }
    } finally {
      setBusyId(null);
    }
  }

  function handleDragStart(event: DragEvent<HTMLElement>, item: Peminjaman) {
    event.dataTransfer.setData('text/plain', item.id);
    event.dataTransfer.effectAllowed = 'move';
    setDraggingItem(item);
    setErrorMessage(null);
  }

  function handleDragEnd() {
    setDraggingItem(null);
    setHoveredStatus(null);
  }

  function handleDragOver(event: DragEvent<HTMLElement>, targetStatus: StatusPeminjaman) {
    if (!draggingItem) return;
    const action = getTransitionAction(draggingItem.status, targetStatus);
    if (!action) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (hoveredStatus !== targetStatus) {
      setHoveredStatus(targetStatus);
    }
  }

  function handleDrop(event: DragEvent<HTMLElement>, targetStatus: StatusPeminjaman) {
    event.preventDefault();
    const droppedId = event.dataTransfer.getData('text/plain');
    const sourceItem =
      draggingItem ?? items.find((candidate) => candidate.id === droppedId) ?? null;

    setDraggingItem(null);
    setHoveredStatus(null);

    if (!sourceItem || sourceItem.status === targetStatus) return;

    const action = getTransitionAction(sourceItem.status, targetStatus);
    if (!action) {
      setErrorMessage(
        `Transisi ${STATUS_PEMINJAMAN_LABEL[sourceItem.status]} → ${STATUS_PEMINJAMAN_LABEL[targetStatus]} tidak diizinkan oleh state machine.`,
      );
      return;
    }

    void executeTransition(sourceItem, action);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/40 px-3.5 py-2.5 text-xs text-slate-300">
        <span>
          Geser kartu antar kolom yang valid:{' '}
          <strong className="text-amber-300">Diajukan</strong> →{' '}
          <strong className="text-emerald-300">Disetujui</strong> /{' '}
          <strong className="text-rose-300">Ditolak</strong>, dan{' '}
          <strong className="text-emerald-300">Disetujui</strong> →{' '}
          <strong className="text-slate-100">Dikembalikan</strong>. Setiap geseran memanggil
          endpoint transaksi resmi.
        </span>
        {totalCount > items.length && (
          <Badge tone="warning">
            Menampilkan {items.length} dari {totalCount} pengajuan
          </Badge>
        )}
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          <span>{successMessage}</span>
          <Button variant="ghost" size="sm" onClick={() => setSuccessMessage(null)}>
            Tutup
          </Button>
        </div>
      )}

      {errorMessage && (
        <ErrorBanner message={errorMessage} onDismiss={() => setErrorMessage(null)} />
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {KANBAN_COLUMNS.map((column) => {
          const columnItems = items.filter((item) => item.status === column.status);
          const transitionForDragging = draggingItem
            ? getTransitionAction(draggingItem.status, column.status)
            : null;
          const isValidTarget = Boolean(transitionForDragging);
          const isInvalidTarget =
            Boolean(draggingItem) && draggingItem?.status !== column.status && !isValidTarget;
          const isDropHovered = isValidTarget && hoveredStatus === column.status;

          return (
            <section
              key={column.status}
              onDragOver={(event) => handleDragOver(event, column.status)}
              onDragLeave={() => {
                if (hoveredStatus === column.status) setHoveredStatus(null);
              }}
              onDrop={(event) => handleDrop(event, column.status)}
              className={cn(
                'flex min-h-[340px] flex-col rounded-xl border border-t-2 border-slate-800 bg-slate-900/40 transition-all',
                COLUMN_ACCENT[column.status],
                isValidTarget && !isDropHovered && 'border-dashed border-slate-600',
                isDropHovered && DROP_ACTIVE_RING[column.status],
                isInvalidTarget && 'opacity-50',
              )}
            >
              <header className="flex items-start justify-between gap-2 border-b border-slate-800/80 px-3.5 py-3">
                <div>
                  <Typography variant="h3" as="h2" className="text-sm font-semibold">
                    {column.title}
                  </Typography>
                  <Typography variant="caption" as="p" className="mt-0.5">
                    {column.description}
                  </Typography>
                </div>
                <Badge tone={column.tone}>{columnItems.length}</Badge>
              </header>

              {isValidTarget && (
                <div className="mx-3 mt-3 rounded-md border border-dashed border-indigo-400/50 bg-indigo-500/10 px-2.5 py-1.5 text-center text-xs font-medium text-indigo-200">
                  {column.status === 'DISETUJUI' && 'Lepas di sini untuk Setujui (kurangi stok)'}
                  {column.status === 'DITOLAK' && 'Lepas di sini untuk Tolak (isi alasan)'}
                  {column.status === 'DIKEMBALIKAN' &&
                    'Lepas di sini untuk Catat Pengembalian (tambah stok)'}
                </div>
              )}

              <div className="flex-1 space-y-2.5 p-3">
                {columnItems.length === 0 ? (
                  <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-slate-800/80 px-3 text-center">
                    <Typography variant="caption">Belum ada pengajuan</Typography>
                  </div>
                ) : (
                  columnItems.map((item) => (
                    <KanbanLoanCard
                      key={item.id}
                      item={item}
                      isBusy={busyId === item.id}
                      isDragging={draggingItem?.id === item.id}
                      onDragStart={handleDragStart}
                      onDragEnd={handleDragEnd}
                      onQuickAction={(target, action) => {
                        void executeTransition(target, action);
                      }}
                    />
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kanban-reject-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleRejectSubmit}
            className="w-full max-w-md space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-2xl"
          >
            <div className="space-y-1">
              <div id="kanban-reject-title">
                <Typography variant="h2" as="h3">
                  Tolak Pengajuan {formatKodePeminjaman(rejectTarget)}
                </Typography>
              </div>
              <Typography variant="muted">
                Peminjam: {rejectTarget.user?.name ?? rejectTarget.userId}. Alasan penolakan wajib
                diisi dan disimpan ke audit log.
              </Typography>
            </div>

            <FormField
              label="Alasan Penolakan"
              htmlFor="kanban-alasan-tolak"
              error={alasanError}
              hint="Minimal 5 karakter, maksimal 500 karakter."
            >
              <Textarea
                id="kanban-alasan-tolak"
                rows={3}
                value={alasanTolak}
                hasError={Boolean(alasanError)}
                onChange={(event) => setAlasanTolak(event.target.value)}
                placeholder="Contoh: Jadwal bentrok dengan praktikum wajib atau alat sedang perawatan"
                autoFocus
              />
            </FormField>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={busyId === rejectTarget.id}
                onClick={() => {
                  setRejectTarget(null);
                  setAlasanTolak('');
                  setAlasanError(undefined);
                }}
              >
                Batal
              </Button>
              <Button type="submit" variant="danger" isLoading={busyId === rejectTarget.id}>
                Konfirmasi Tolak
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
