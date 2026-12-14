import type { DragEvent } from 'react';
import { Link } from 'react-router';
import { isOverdue, type Peminjaman } from '@fp-pweb/shared';
import { Badge, Button, Spinner, Typography } from '@/components/atoms';
import { StatusPill } from '@/components/molecules/StatusPill';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import {
  formatKodePeminjaman,
  getAllowedActions,
  getDisplayStatus,
} from '@/lib/peminjamanStatus';
import type { PeminjamanAction } from '@/types/peminjaman.types';

export interface KanbanLoanCardProps {
  item: Peminjaman;
  isBusy: boolean;
  isDragging: boolean;
  onDragStart: (event: DragEvent<HTMLElement>, item: Peminjaman) => void;
  onDragEnd: () => void;
  onQuickAction: (item: Peminjaman, action: PeminjamanAction) => void;
}

export function KanbanLoanCard({
  item,
  isBusy,
  isDragging,
  onDragStart,
  onDragEnd,
  onQuickAction,
}: KanbanLoanCardProps) {
  const allowedActions = getAllowedActions(item.status);
  const canDrag = allowedActions.length > 0 && !isBusy;
  const overdue = isOverdue(item.status, item.tanggalKembali);
  const display = getDisplayStatus(item.status, item.tanggalKembali);
  const totalUnit = item.detail.reduce((sum, detail) => sum + detail.jumlah, 0);
  const previewAlat = item.detail.slice(0, 2);
  const sisaAlat = item.detail.length - previewAlat.length;

  return (
    <article
      draggable={canDrag}
      onDragStart={(event) => {
        if (!canDrag) {
          event.preventDefault();
          return;
        }
        onDragStart(event, item);
      }}
      onDragEnd={onDragEnd}
      className={cn(
        'space-y-3 rounded-xl border bg-white p-3.5 shadow-xs transition-all',
        overdue ? 'border-rose-300' : 'border-sky-100',
        canDrag && 'cursor-grab hover:border-sky-200 active:cursor-grabbing',
        isDragging && 'scale-[0.98] opacity-50 ring-2 ring-sky-400',
        isBusy && 'pointer-events-none opacity-70',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            to={`/admin/peminjaman/${item.id}`}
            className="font-mono text-xs font-medium text-[#1462D8] hover:text-[#1462D8]"
          >
            {formatKodePeminjaman(item)}
          </Link>
          <Typography variant="body" as="p" className="mt-0.5 truncate font-medium text-slate-800">
            {item.user?.name ?? item.userId}
          </Typography>
          <Typography variant="caption" as="p" className="truncate">
            {item.user?.email ?? '—'}
          </Typography>
        </div>

        <div className="shrink-0">
          {isBusy ? (
            <Spinner size="sm" />
          ) : overdue ? (
            <StatusPill label={display.label} tone={display.tone} />
          ) : canDrag ? (
            <Badge tone="neutral" className="text-[10px] uppercase tracking-wider">
              Geser
            </Badge>
          ) : null}
        </div>
      </div>

      {item.keperluan && (
        <Typography variant="caption" as="p" className="line-clamp-2 text-slate-600">
          {item.keperluan}
        </Typography>
      )}

      <div className="space-y-1 rounded-md border border-sky-100 bg-white px-2.5 py-2 text-xs text-slate-600">
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {item.detail.length} jenis · {totalUnit} unit
          </span>
          <span>
            {formatDate(item.tanggalPinjam)} – {formatDate(item.tanggalKembali)}
          </span>
        </div>
        <ul className="space-y-0.5 pt-1 text-slate-700">
          {previewAlat.map((detail) => (
            <li key={detail.id} className="flex items-center justify-between gap-2">
              <span className="truncate">{detail.alat?.nama ?? detail.alatId}</span>
              <span className="shrink-0 font-mono text-[11px] text-slate-500">
                ×{detail.jumlah}
              </span>
            </li>
          ))}
          {sisaAlat > 0 && (
            <li className="text-[11px] text-slate-500">+{sisaAlat} alat lainnya</li>
          )}
        </ul>
      </div>

      {item.status === 'DITOLAK' && item.alasanTolak && (
        <Typography
          variant="caption"
          as="p"
          className="line-clamp-2 rounded border border-rose-200 bg-rose-50 px-2 py-1 text-rose-700"
        >
          Alasan: {item.alasanTolak}
        </Typography>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-100 pt-2.5">
        <Link
          to={`/admin/peminjaman/${item.id}`}
          className="text-xs font-medium text-[#1462D8] hover:text-[#1462D8]"
        >
          Detail →
        </Link>

        {allowedActions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {allowedActions.includes('setujui') && (
              <Button
                size="sm"
                variant="primary"
                disabled={isBusy}
                onClick={() => onQuickAction(item, 'setujui')}
                className="h-7 px-2.5 text-xs"
              >
                Setujui
              </Button>
            )}
            {allowedActions.includes('tolak') && (
              <Button
                size="sm"
                variant="danger"
                disabled={isBusy}
                onClick={() => onQuickAction(item, 'tolak')}
                className="h-7 px-2.5 text-xs"
              >
                Tolak
              </Button>
            )}
            {allowedActions.includes('kembalikan') && (
              <Button
                size="sm"
                variant="secondary"
                disabled={isBusy}
                onClick={() => onQuickAction(item, 'kembalikan')}
                className="h-7 px-2.5 text-xs"
              >
                Kembalikan
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
