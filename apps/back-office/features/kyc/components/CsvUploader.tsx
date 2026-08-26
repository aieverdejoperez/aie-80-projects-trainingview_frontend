'use client';

import { Button } from '@shared/ui';
import { useRef, useState } from 'react';
import { useUploadCsvMutation } from '../api/mutations/useUploadCsvMutation';

export function CsvUploader({ distributorId }: { distributorId: string }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadMutation = useUploadCsvMutation(distributorId);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processFile(file);
    }
    // reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const processFile = async (file: File) => {
    if (!file.name.endsWith('.csv')) {
      alert('Por favor, sube un archivo con extensión .csv');
      return;
    }

    try {
      await uploadMutation.mutateAsync(file);
      alert(
        'CSV procesado exitosamente. Los usuarios han sido importados y se les ha asignado licencia.',
      );
    } catch (e) {
      console.error(e);
      alert(
        'Ocurrió un error al procesar el archivo CSV. Verifica que haya licencias disponibles y que el formato sea correcto.',
      );
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  return (
    <div
      className={`relative rounded-md border-2 border-dashed p-1 transition-colors ${
        isDragging ? 'border-primary bg-primary/10' : 'border-transparent'
      }`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <input
        type="file"
        accept=".csv"
        className="hidden"
        ref={fileInputRef}
        onChange={handleFileChange}
      />
      <Button
        variant="primary"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploadMutation.isPending}
        eventId={'backoffice.kyc.users.csv_upload'}
      >
        {uploadMutation.isPending ? 'Subiendo...' : 'Subir CSV (Drag & Drop)'}
      </Button>
    </div>
  );
}
