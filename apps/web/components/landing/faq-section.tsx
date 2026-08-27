'use client';

import { Icon } from '@/shared/ui';
import { useState } from 'react';

// CMP-R001.C001-LND-FAQ — preguntas frecuentes para manejar objeciones antes del cierre.

const FAQS: { q: string; a: string }[] = [
  {
    q: '¿Funciona con mi Garmin, Apple Watch, Polar o Wahoo?',
    a: 'Sí. TrainingView se sincroniza directamente con Garmin Connect, Strava, Apple Health, Polar Flow y Wahoo. Importamos tu historial completo desde el primer día — sin exportaciones manuales. Si tu dispositivo sube datos a Strava, funciona.',
  },
  {
    q: '¿Qué hace SIKU AI exactamente?',
    a: 'SIKU lee tus métricas de sueño, variabilidad cardíaca (HRV), frecuencia cardíaca en reposo y carga de entrenamiento de los últimos 90 días. Cada mañana genera la sesión óptima para ese día y reajusta el resto de la semana si detecta fatiga acumulada, enfermedad o cambios en tu calendario. No es solo análisis: actúa sobre tu plan.',
  },
  {
    q: '¿Necesito saber qué es Carga NM, CV, MET o potencia funcional?',
    a: 'No. TrainingView traduce todos los conceptos técnicos a lenguaje humano. "Tu forma está en el 82% de su pico — buen momento para una sesión de calidad" en vez de "Carga NM 82, CV 64, MET 18". Si quieres profundizar, las métricas avanzadas están disponibles con un solo clic.',
  },
  {
    q: '¿Puede SIKU reemplazar a mi entrenador personal?',
    a: 'Para la mayoría de atletas aficionados, sí. SIKU gestiona la periodización, la carga semanal y el ajuste diario mejor que un plan genérico de €20. Para atletas de élite o con objetivos muy específicos, el plan ELITE incluye una sesión mensual con un coach certificado que revisa tu progreso junto a SIKU.',
  },
  {
    q: '¿Qué pasa cuando acaban los 14 días de prueba?',
    a: 'Pasas automáticamente al plan FREE — sin cargos, sin sorpresas. Conservas todo tu historial y tus datos. Si quieres seguir con SIKU AI y las funciones avanzadas, puedes activar PRO cuando quieras. Nunca necesitamos tu tarjeta para empezar.',
  },
  {
    q: '¿Mis datos de salud y entrenamiento están seguros?',
    a: 'Sí. TrainingView cumple con el RGPD europeo, cifra todos los datos en tránsito y en reposo, y nunca vende ni comparte tu información con terceros. Los datos de salud se procesan en servidores ubicados en la Unión Europea. Puedes exportar o eliminar tu cuenta en cualquier momento.',
  },
  {
    q: '¿Puedo usar TrainingView para varios deportes a la vez?',
    a: 'En PRO y ELITE, sí — deportes ilimitados y métricas específicas para cada uno. En FREE, un deporte activo a la vez. TrainingView es la única plataforma con iconografía, zonas y métricas consistentes para triatlón, running, ciclismo, natación, fuerza, trail, yoga y ski.',
  },
  {
    q: '¿Cómo funciona el coach 1:1 del plan ELITE?',
    a: 'Cada mes recibirás una videollamada de 45 minutos con un entrenador certificado (RFEC, FETRI o similar). El coach accede a tu dashboard, revisa tus métricas reales y ajusta los objetivos de la temporada. Es un coach humano apoyado por los datos de SIKU — no un chatbot.',
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-[var(--color-border)] last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 py-5 text-left outline-none focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
      >
        <span className="text-[17px] font-semibold text-[color:var(--color-text-strong)]">{q}</span>
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-muted)] transition-transform duration-200"
          style={{ transform: open ? 'rotate(45deg)' : 'rotate(0deg)' }}
          aria-hidden="true"
        >
          <Icon name="plus" size={14} />
        </span>
      </button>
      {open && (
        <p className="pb-5 text-[15px] leading-[1.65] text-[var(--color-text-muted)]">{a}</p>
      )}
    </div>
  );
}

export function FaqSection() {
  return (
    <section className="w-full bg-[var(--color-surface)]" data-component-id="CMP-R001.C001-LND-FAQ">
      <div className="mx-auto flex max-w-[1184px] flex-col items-center gap-12 px-5 py-20 sm:px-8 lg:px-12">
        <div className="flex max-w-[560px] flex-col items-center gap-3 text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
            FAQ
          </span>
          <h2 className="font-[family-name:var(--font-display)] text-[38px] font-extrabold leading-[1.08] tracking-[-0.76px] text-[color:var(--color-text-strong)]">
            Preguntas frecuentes
          </h2>
          <p className="text-lg leading-[1.55] text-[var(--color-text-muted)]">
            Todo lo que necesitas saber antes de empezar. Si tienes más dudas, escríbenos.
          </p>
        </div>

        <div className="w-full max-w-[800px]">
          {FAQS.map((faq) => (
            <FaqItem key={faq.q} q={faq.q} a={faq.a} />
          ))}
        </div>
      </div>
    </section>
  );
}
