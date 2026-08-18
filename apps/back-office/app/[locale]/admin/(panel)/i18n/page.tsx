'use client';

import { SupportedLocalesManager } from '@/components/admin/supported-locales-manager';
import { TranslationWorkbench } from '@/components/admin/translation-workbench';
import {
  type I18nResponse,
  fetchI18n,
  patchI18nEntry,
} from '@/features/admin/api/contracts/product-config.contract';
import {
  type SupportedLocale,
  fetchSupportedLocales,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useHasPermission, useRequirePermission } from '@/lib/admin/use-require-permission';
import { SUPPORTED_LOCALES } from '@/lib/i18n/locales';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';

// SSoT de locales = apps/web/lib/i18n/locales.ts (7 idiomas, incluye `ca`).
const FALLBACK_SUPPORTED_LOCALES = SUPPORTED_LOCALES;

export default function AdminI18nPage() {
  return (
    <Suspense fallback={null}>
      <AdminI18nContent />
    </Suspense>
  );
}

function AdminI18nContent() {
  useRequirePermission('i18n.read');

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const modelKey = searchParams.get('model') ?? 'catalog';
  const localeParam = searchParams.get('locale');
  const localeMode = localeParam && localeParam !== '' ? localeParam : 'all';
  const allLocalesConfirmed = localeMode !== 'all' || searchParams.get('confirm') === '1';

  const [data, setData] = useState<I18nResponse | null>(null);
  const [supportedLocaleItems, setSupportedLocaleItems] = useState<SupportedLocale[]>([]);
  const [loading, setLoading] = useState(true);

  // 1. Añadimos un estado para guardar el mensaje de error de los locales
  const [localesError, setLocalesError] = useState<string | null>(null);

  const canManageLocales = useHasPermission('i18n.write');

  const supportedLocales = data?.supportedLocales ?? [...FALLBACK_SUPPORTED_LOCALES];
  const defaultLocale = data?.defaultLocale ?? 'es';
  const modelLabel = useMemo(() => {
    if (modelKey === 'catalog') return 'Catálogo';
    return modelKey.replace(/[_-]+/g, ' ');
  }, [modelKey]);
  const modelContext = useMemo(() => {
    if (modelKey === 'catalog') {
      return 'Contexto activo: catálogo base traducible · conserva el separador entre modelo, locale y valor.';
    }
    return `Contexto activo: modelo ${modelLabel} · conserva su propio contexto de datos y locales asociados.`;
  }, [modelKey, modelLabel]);

  useEffect(() => {
    let cancelled = false;

    async function reload() {
      try {
        setLocalesError(null); // Limpiamos errores previos
        const locales = await fetchSupportedLocales();
        if (!cancelled) setSupportedLocaleItems(locales);
      } catch (err) {
        if (!cancelled) {
          setSupportedLocaleItems([]);
          // Guardamos el mensaje ("No tienes permisos para ver los locales soportados.")
          setLocalesError(err instanceof Error ? err.message : 'Error desconocido');
        }
      }
    }

    void reload();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function reload() {
      if (localeMode === 'all' && !allLocalesConfirmed) {
        setData(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const res = await fetchI18n(localeMode === 'all' ? undefined : localeMode);
        if (!cancelled) setData(res);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void reload();

    return () => {
      cancelled = true;
    };
  }, [allLocalesConfirmed, localeMode]);

  function replaceQuery(nextLocaleMode: string | 'all', confirmAll: boolean) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('model', modelKey);

    if (nextLocaleMode === 'all') {
      params.set('locale', 'all');
      if (confirmAll) params.set('confirm', '1');
      else params.delete('confirm');
    } else {
      params.set('locale', nextLocaleMode);
      params.delete('confirm');
    }

    router.replace(`${pathname}?${params.toString()}`);
  }

  function handleLocaleModeChange(nextLocaleMode: string | 'all') {
    replaceQuery(nextLocaleMode, false);
  }

  function handleConfirmAllLocales() {
    replaceQuery('all', true);
  }

  async function handleSaveTranslation(input: {
    key: string;
    locale: string;
    value: string;
  }) {
    await patchI18nEntry(input.key, input.locale, input.value);
    await emitAudit({
      action: 'admin.i18n.update',
      entity: { type: 'i18n_entry', id: input.key },
      severity: 'INFO',
      reason: `Traducción ${input.locale} actualizada para clave ${input.key} en ${modelLabel}`,
    });

    const res = await fetchI18n(localeMode === 'all' ? undefined : localeMode);
    setData(res);
  }

  async function reloadSupportedLocales() {
    try {
      setLocalesError(null);
      const locales = await fetchSupportedLocales();
      setSupportedLocaleItems(locales);
    } catch (err) {
      setSupportedLocaleItems([]);
      setLocalesError(err instanceof Error ? err.message : 'Error al recargar locales');
    }
  }

  return (
    <>
      {localesError && (
        <div
          className="mb-4 p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
          role="alert"
        >
          <span className="font-medium">Aviso:</span> {localesError}
        </div>
      )}
      <div className="mb-4">
        <SupportedLocalesManager
          supportedLocales={supportedLocaleItems}
          canManage={canManageLocales}
          loading={supportedLocaleItems.length === 0 && loading && !localesError} // Evitamos spinner infinito si hay error
          onChanged={reloadSupportedLocales}
        />
      </div>
      <TranslationWorkbench
        componentPrefix="CMP-R025.C11"
        modelLabel={modelLabel}
        modelContext={modelContext}
        resourceLabel="Editor de traducciones"
        supportedLocales={supportedLocales as string[]}
        defaultLocale={defaultLocale}
        localeMode={localeMode}
        allLocalesConfirmed={allLocalesConfirmed}
        entries={data?.entries ?? []}
        loading={loading}
        onLocaleModeChange={handleLocaleModeChange}
        onConfirmAllLocales={handleConfirmAllLocales}
        onSaveTranslation={handleSaveTranslation}
      />
    </>
  );
}
