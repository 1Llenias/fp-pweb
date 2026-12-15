import { useRef, useState, type ChangeEvent } from 'react';
import { Button, Input, Typography } from '@/components/atoms';
import { FormField } from '@/components/molecules/FormField';
import { PRESET_ALAT_IMAGES } from '@/lib/alatImages';
import { cn } from '@/lib/cn';

export interface AlatImageFieldProps {
  value: string;
  onChange: (nextValue: string) => void;
  error?: string;
}

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('Gagal membaca file SVG.'));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 640;
        const maxH = 480;
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
      img.src = String(reader.result ?? '');
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export function AlatImageField({ value, onChange, error }: AlatImageFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Pilih file gambar (PNG, JPG, WebP, atau SVG).');
      return;
    }

    setUploadError(null);
    setIsProcessing(true);
    try {
      const dataUrl = await compressImageFile(file);
      if (dataUrl.length > 580_000) {
        setUploadError('Ukuran gambar terlalu besar setelah dikompres. Gunakan gambar lebih kecil atau URL.');
        return;
      }
      onChange(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* Live Preview */}
        <div className="flex h-36 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-sky-100 bg-[#F4F8FF] sm:w-48">
          {value ? (
            <img
              src={value}
              alt="Preview gambar alat"
              className="h-full w-full object-contain p-2"
            />
          ) : (
            <span className="px-3 text-center text-xs text-slate-400">
              Belum ada gambar dipilih
            </span>
          )}
        </div>

        {/* Upload & URL Controls */}
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
            >
              {isProcessing ? 'Memproses...' : 'Upload dari Komputer'}
            </Button>
            {value && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setUploadError(null);
                  onChange('');
                }}
              >
                Hapus Gambar
              </Button>
            )}
          </div>

          <FormField
            label="Atau tempel URL gambar"
            htmlFor="imageUrl"
            hint="Mendukung tautan https://..., path /images/alat/..., atau upload langsung dari komputer."
            error={uploadError ?? error}
          >
            <Input
              id="imageUrl"
              name="imageUrl"
              value={value.startsWith('data:') ? '' : value}
              onChange={(event) => {
                setUploadError(null);
                onChange(event.target.value);
              }}
              hasError={Boolean(uploadError ?? error)}
              placeholder={
                value.startsWith('data:')
                  ? 'Gambar terupload dari komputer (hapus atau tempel URL baru untuk mengganti)'
                  : 'https://contoh.com/gambar-alat.jpg'
              }
            />
          </FormField>
        </div>
      </div>

      {/* Studio Preset Gallery */}
      <div className="space-y-2">
        <Typography variant="caption" as="p" className="font-semibold text-slate-600">
          Atau pilih ikon perangkat bawaan lab:
        </Typography>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-8">
          {PRESET_ALAT_IMAGES.map((preset) => {
            const isSelected = value === preset.src;
            return (
              <button
                key={preset.src}
                type="button"
                onClick={() => {
                  setUploadError(null);
                  onChange(preset.src);
                }}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition-all',
                  isSelected
                    ? 'border-[#1462D8] bg-[#EBF4FF] ring-2 ring-[#1462D8]/25'
                    : 'border-sky-100 bg-white hover:border-sky-300 hover:bg-[#F8FBFF]',
                )}
              >
                <img
                  src={preset.src}
                  alt={preset.label}
                  className="h-10 w-10 object-contain"
                />
                <span className="line-clamp-1 w-full text-[10px] font-medium text-slate-600">
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
