import { Link } from '@/lib/i18n/link';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'La Mejor Alternativa a TrainingPeaks en 2026 | TrainingView',
  description:
    '¿Buscas una alternativa a TrainingPeaks? Descubre por qué TrainingView ofrece métricas más seguras (adiós al FTP estático), IA nativa y un marketplace integrado, por un precio mucho menor.',
};

const SECCION = 'px-5 py-10 sm:px-8 md:px-12 lg:px-20 lg:py-14';

export default function TrainingPeaksAlternativePage() {
  return (
    <div data-page-id="PAGE-TRAININGPEAKS-ALTERNATIVE">
      {/* Hero Section */}
      <section className="flex justify-center bg-[var(--color-bg)] px-5 pb-6 pt-12 sm:px-8 md:px-12 lg:px-20 lg:pb-8 lg:pt-16">
        <div className="flex w-full max-w-[1024px] flex-col items-center text-center gap-6">
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--color-primary)] bg-[var(--color-primary)]/10 px-3 py-1 rounded-full">
            TrainingView vs TrainingPeaks
          </span>
          <h1 className="max-w-[18ch] font-[family-name:var(--font-display)] text-3xl font-bold leading-[1.1] tracking-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
            El entrenamiento ha evolucionado. Tu plataforma también debería hacerlo.
          </h1>
          <p className="max-w-[62ch] text-[15px] leading-relaxed text-[var(--color-text-muted)] sm:text-lg">
            Si sientes que TrainingPeaks se ha quedado estancado en métricas de hace 15 años (como
            el FTP estático) y precios premium injustificados, es hora de cambiar. TrainingView es
            el ecosistema multi-deporte con IA nativa y conexión real entre deportistas y
            entrenadores.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <Link
              href="/signup"
              className="flex h-[52px] items-center justify-center rounded-full bg-[var(--color-primary)] px-8 text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)]"
            >
              Prueba TrainingView Gratis
            </Link>
            <a
              href="#comparativa"
              className="flex h-[52px] items-center justify-center rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] px-8 text-md font-semibold text-[var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-border)]"
            >
              Ver la comparativa completa
            </a>
          </div>
        </div>
      </section>

      {/* The Problem Section */}
      <section className={`flex flex-col items-center bg-[var(--color-surface)] ${SECCION}`}>
        <div className="w-full max-w-[1024px] flex flex-col md:flex-row gap-12 items-center">
          <div className="flex-1 space-y-6">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl">
              El mito del FTP y el TSS®: Por qué tus métricas actuales no son 100% seguras.
            </h2>
            <div className="space-y-4 text-[15px] leading-relaxed text-[var(--color-text-muted)]">
              <p>
                Durante años, la industria del entrenamiento nos ha hecho depender del FTP y del TSS
                (Training Stress Score). Pero la realidad fisiológica es otra:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong className="text-[var(--color-text-strong)]">
                    El FTP no es estático:
                  </strong>{' '}
                  Tu umbral cambia día a día, pero las plataformas tradicionales te obligan a basar
                  meses de entrenamiento en un solo test puntual. Si tu FTP está desactualizado, tus
                  zonas de entrenamiento son erróneas.
                </li>
                <li>
                  <strong className="text-[var(--color-text-strong)]">
                    El TSS ignora la fatiga real:
                  </strong>{' '}
                  Trata igual 100 TSS hechos en zona 2 que 100 TSS hechos a base de sprints
                  anaeróbicos. Fisiológicamente, el impacto es completamente distinto.
                </li>
              </ul>
              <div className="mt-6 p-5 bg-[var(--color-bg)] rounded-xl border border-[var(--color-primary)]/20">
                <h3 className="font-bold text-[var(--color-primary)] mb-2">
                  La Solución TrainingView
                </h3>
                <p>
                  No dependemos de un número rígido. Gracias a <strong>SIKU AI</strong> (nuestra
                  Inteligencia Artificial nativa), cruzamos todo tu contexto, perfil de potencia
                  dinámico y desgaste real para ofrecerte cargas adaptativas que sí respetan cómo
                  funciona tu cuerpo.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison Table Section */}
      <section
        id="comparativa"
        className={`flex flex-col items-center bg-[var(--color-bg)] ${SECCION}`}
      >
        <div className="w-full max-w-[1024px] space-y-8">
          <div className="text-center space-y-4">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl">
              Comparativa frente a frente
            </h2>
            <p className="text-[var(--color-text-muted)]">TrainingView vs TrainingPeaks Premium</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm sm:text-base">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="py-4 px-4 font-semibold text-[var(--color-text-strong)] w-1/3">
                    Característica
                  </th>
                  <th className="py-4 px-4 font-semibold text-[var(--color-primary)] w-1/3 bg-[var(--color-primary)]/5 rounded-t-xl text-center">
                    TrainingView
                  </th>
                  <th className="py-4 px-4 font-semibold text-[var(--color-text-muted)] w-1/3 text-center">
                    TrainingPeaks Premium
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {[
                  {
                    feature: 'Enfoque Principal',
                    tv: 'Ecosistema Social y Adaptativo',
                    tp: 'Herramienta Analítica Tradicional',
                    tvIcon: <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto mb-1" />,
                    tpIcon: <AlertTriangle className="w-5 h-5 text-yellow-500 mx-auto mb-1" />,
                  },
                  {
                    feature: 'Asistente de Entrenamiento',
                    tv: 'SIKU AI (Nativo, Multi-agente)',
                    tp: 'Análisis manual del atleta',
                    tvIcon: <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto mb-1" />,
                    tpIcon: <XCircle className="w-5 h-5 text-red-400 mx-auto mb-1" />,
                  },
                  {
                    feature: 'Métricas de Carga',
                    tv: 'Dinámicas, contextuales al sistema',
                    tp: 'Basadas en FTP/TSS® estático',
                    tvIcon: <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto mb-1" />,
                    tpIcon: <AlertTriangle className="w-5 h-5 text-yellow-500 mx-auto mb-1" />,
                  },
                  {
                    feature: 'Ecosistema de Servicios',
                    tv: 'Train-Link (Marketplace integrado)',
                    tp: 'Directorio externo de entrenadores',
                    tvIcon: <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto mb-1" />,
                    tpIcon: <XCircle className="w-5 h-5 text-red-400 mx-auto mb-1" />,
                  },
                  {
                    feature: 'Soporte Multi-Deporte',
                    tv: 'Nativo (8 deportes desde Día 1)',
                    tp: 'Centrado en Ciclismo/Triatlón',
                    tvIcon: <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto mb-1" />,
                    tpIcon: <AlertTriangle className="w-5 h-5 text-yellow-500 mx-auto mb-1" />,
                  },
                  {
                    feature: 'Comunicación',
                    tv: 'Chat integrado nativo en tiempo real',
                    tp: 'Notas en comentarios estáticos',
                    tvIcon: <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto mb-1" />,
                    tpIcon: <XCircle className="w-5 h-5 text-red-400 mx-auto mb-1" />,
                  },
                ].map((row, i) => (
                  <tr key={i} className="hover:bg-[var(--color-surface)]/50 transition-colors">
                    <td className="py-4 px-4 text-[var(--color-text-strong)] font-medium">
                      {row.feature}
                    </td>
                    <td className="py-4 px-4 text-center bg-[var(--color-primary)]/5">
                      {row.tvIcon}
                      <span className="font-semibold text-[var(--color-text-strong)]">
                        {row.tv}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center text-[var(--color-text-muted)]">
                      {row.tpIcon}
                      {row.tp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Ecosystem Section */}
      <section className={`flex flex-col items-center bg-[var(--color-surface)] ${SECCION}`}>
        <div className="w-full max-w-[1024px] text-center space-y-6">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl">
            Mucho más que gráficas de rendimiento.
          </h2>
          <p className="max-w-[70ch] mx-auto text-[15px] leading-relaxed text-[var(--color-text-muted)] sm:text-lg">
            TrainingPeaks se diseñó como una calculadora de gráficos para entrenadores. TrainingView
            nace como un ecosistema. Con nuestro marketplace <strong>Train-Link</strong>, no solo
            planificas tu semana, sino que conectas directamente con fisioterapeutas, nutricionistas
            y clubes, todo sin salir de la plataforma. Todo tu equipo, trabajando sobre los mismos
            datos reales.
          </p>
        </div>
      </section>

      {/* CTA Section */}
      <section className="flex flex-col items-center gap-4 bg-[var(--color-bg)] px-5 py-12 sm:px-8 md:px-12 lg:px-20 lg:py-16">
        <h2 className="max-w-[24ch] text-balance text-center font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl">
          Cámbiate a TrainingView hoy mismo.
        </h2>
        <p className="max-w-[60ch] text-center text-[15px] leading-normal text-[var(--color-text-muted)] sm:text-base">
          ¿Te asusta perder tus datos históricos? Sincroniza tus históricos de Garmin y Strava en
          minutos y deja que SIKU AI analice tu estado de forma desde el primer segundo.
        </p>
        <Link
          href="/signup"
          className="mt-4 flex h-[52px] w-full max-w-[240px] items-center justify-center rounded-full bg-[var(--color-primary)] px-6 text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)]"
        >
          Crear mi cuenta gratis
        </Link>
        <p className="mt-8 text-center text-[11px] text-[var(--color-text-muted)]/70 max-w-[800px]">
          TrainingPeaks® y TSS® son marcas registradas de Peaksware, LLC. TrainingView no está
          afiliada, asociada, autorizada, respaldada ni conectada oficialmente de ninguna manera con
          Peaksware, LLC.
        </p>
      </section>
    </div>
  );
}
