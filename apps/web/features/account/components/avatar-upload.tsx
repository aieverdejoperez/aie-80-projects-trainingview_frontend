'use client';

// avatar-upload.tsx — sub-componente PRESENTACIONAL del perfil (R047 / R24.C01).
// Migrado 1:1 de components/settings/avatar-upload.tsx al feature account (split
// view/container). No tiene container propio: lo consume profile-view.tsx.
//
// Avatar 96px circular + overlay editable + crop modal 1:1.
//   1) Input file (image/*) → onChange → preview (sin subir a servidor — mock FE)
//   2) Modal CropModal 1:1 (recorte centrado fijo)
//   3) Confirmar → onChange(dataURL) → el padre persiste vía updateProfile({ avatar_url })
//
// Primitivas @/shared/ui (Button, Input, Text) — sin elementos button/input crudos (B4/B5).

import { Button, Input, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { Camera, Trash2, Upload } from 'lucide-react';
import { useId, useRef, useState } from 'react';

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
          <span className="flex h-full w-full items-center justify-center text-3xl font-bold text-[color:var(--color-on-primary)]">
            {fallbackInitials}
          </span>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          eventId="settings.profile.avatar.change"
          onClick={pick}
          aria-label="Cambiar foto"
          className="absolute inset-x-0 bottom-0 flex h-7 items-center justify-center rounded-none bg-black/45 p-0 text-[color:var(--color-on-primary)] backdrop-blur-sm hover:bg-black/65 hover:opacity-100"
        >
          <Camera size={14} />
        </Button>
      </div>

      <div className="min-w-0 flex-1">
        <Text as="div" size="sm" weight="medium" tone="base" className="mb-2">
          Foto de perfil
        </Text>
        <Text as="div" size="xs" tone="muted" className="mb-2 leading-normal">
          PNG/JPG/WEBP · máx. 5 MB · se recortará a 1:1.
        </Text>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            eventId="settings.profile.avatar.change"
            iconLeft={<Upload size={14} />}
            onClick={pick}
          >
            Subir nueva
          </Button>
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              eventId="settings.profile.avatar.remove"
              iconLeft={<Trash2 size={14} />}
              onClick={clearAvatar}
            >
              Quitar
            </Button>
          )}
        </div>
        {error && (
          <Text as="p" role="alert" size="xs" weight="medium" tone="danger" className="mt-2">
            {error}
          </Text>
        )}
        <Input
          ref={inputRef}
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={onFile}
        />
      </div>

      {previewUrl && (
        <CropModal src={previewUrl} onCancel={() => setPreviewUrl(null)} onConfirm={confirmCrop} />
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
    const cropSize = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - cropSize) / 2;
    const sy = (img.naturalHeight - cropSize) / 2;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setConfirming(false);
      return;
    }
    ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, 256, 256);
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
        <Text as="h3" size="lg" weight="semibold" tone="strong" className="mb-1">
          Recortar avatar
        </Text>
        <Text as="p" size="xs" tone="muted" className="mb-4">
          Tomaremos el centro de la imagen en 1:1. La imagen final será 256×256 px.
        </Text>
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
          <Button
            type="button"
            variant="ghost"
            eventId="settings.profile.avatar.crop_cancel"
            onClick={onCancel}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            eventId="settings.profile.avatar.crop_confirm"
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
