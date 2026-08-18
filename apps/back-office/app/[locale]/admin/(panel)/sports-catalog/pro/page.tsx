'use client';

import { useDict } from '@/lib/i18n-admin';
import { sportsCatalogDict } from '@/lib/i18n-admin/dictionaries/sports-catalog';
import { ProCatalogGrid } from '../_components/pro-catalog-grid';

export default function ProCatalogPage() {
  const t = useDict(sportsCatalogDict);

  return (
    <div className="flex flex-col gap-4">
      <ProCatalogGrid t={t} />
    </div>
  );
}
