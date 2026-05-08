'use client';

import { Camera, Trash2, Upload } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';

// CMP-R047-AvatarUpload — avatar 96px circular + overlay editable + crop modal 1:1.
// R24.C01 spec UIUX: editable con botón overlay "Cambiar foto" · upload local sin subir
// a servidor (frontend mock); en backend real será multipart → S3/CDN. R002.C052 reutiliza.
//
// Flujo:
//   1) input file (image/*) → onChange → muestra preview (sin subir)
//   2) Modal CropModal 1:1 (recorte centrado fijo, podría extenderse con zoom/drag)
//   3) Confirmar → onConfirm(dataURL) → padre persiste vía updateUserProfile({ avatar_url })

interface AvatarUploadProps {
  value: string | null;
  fallbackInitials: string;
  onChange: (dataUrlOrNull: string | null) => void;
  size?: number;
}

export function AvatarUpload({ value, fallbackInitials, onChange, size = 96 }: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  function pick() {
    inputRef.current?.click();
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Formato no soportado. Usa JPG, PNG o WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('La imagen excede 5 MB.');
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(String(reader.result));
    reader.readAsDataURL(file);
  }

  function confirmCrop(dataUrl: string) {
    onChange(dataUrl);
    setPreviewUrl(null);
  }

  function clearAvatar() {
    onChange(null);
  }

  return (
    <div className="flex items-center gap-5" data-component-id="CMP-R047-AvatarUpload">
      <div
        className="relative shrink-0 overflow-hidden rounded-full border border-[color:var(--color-border)] bg-[image:linear-gradient(135deg,var(--color-primary),var(--color-primary-deep))]"
        style={{ width: size, height: size }}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Avatar actual" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-[28px] font-bold text-white">
            {fallbackInitials}
          </span>
        )}
        <button
          type="button"
          onClick={pick}
          aria-label="Cambiar foto"
          className="absolute inset-x-0 bottom-0 flex h-7 items-center justify-center bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65"
        >
          <Camera size={14} />
        </button>
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-2 text-[13px] font-medium text-[color:var(--color-text)]">
          Foto de perfil
        </div>
        <div className="mb-2 text-[12px] leading-[1.45] text-[color:var(--color-text-muted)]">
          PNG/JPG/WEBP · máx. 5 MB · se recortará a 1:1.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={pick}>
            <Upload size={14} /> Subir nueva
          </Button>
          {value && (
            <Button type="button" variant="ghost" size="sm" onClick={clearAvatar}>
              <Trash2 size={14} /> Quitar
            </Button>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-2 text-[12px] font-medium text-[color:var(--color-danger)]">
            {error}
          </p>
        )}
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={onFile}
        />
      </div>

      {previewUrl && (
        <CropModal
          src={previewUrl}
          onCancel={() => setPreviewUrl(null)}
          onConfirm={confirmCrop}
        />
      )}
    </div>
  );
}

// CMP-R047-AvatarCropModal — recorte cuadrado 1:1 centrado con preview circular.
// Implementación ligera: canvas que toma el min(width,height) centrado.
function CropModal({
  src,
  onCancel,
  onConfirm,
}: {
  src: string;
  onCancel: () => void;
  onConfirm: (dataUrl: string) => void;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [confirming, setConfirming] = useState(false);

  function process() {
    const img = imgRef.current;
    if (!img) return;
    setConfirming(true);
    const size = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - size) / 2;
    const sy = (img.naturalHeight - size) / 2;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setConfirming(false);
      return;
    }
    ctx.drawImage(img, sx, sy, size, size, 0, 0, 256, 256);
    const out = canvas.toDataURL('image/png');
    onConfirm(out);
  }

  return (
    <div
      role="dialog"
      aria-label="Recorte de avatar"
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/55 p-4"
    >
      <div className="w-full max-w-[420px] rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-2xl">
        <h3 className="mb-1 text-[16px] font-semibold text-[color:var(--color-text-strong)]">
          Recortar avatar
        </h3>
        <p className="mb-4 text-[12.5px] text-[color:var(--color-text-muted)]">
          Tomaremos el centro de la imagen en 1:1. La imagen final será 256×256 px.
        </p>
        <div className="mx-auto mb-5 h-[220px] w-[220px] overflow-hidden rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={src}
            alt="Preview"
            className="h-full w-full object-cover"
            crossOrigin="anonymous"
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={process}
            disabled={confirming}
            className={cn(confirming && 'opacity-60')}
          >
            {confirming ? 'Aplicando…' : 'Aplicar recorte'}
          </Button>
        </div>
      </div>
    </div>
  );
}
