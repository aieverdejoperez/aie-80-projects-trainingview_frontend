import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

// CMP-R001.C001-LND-Audiences — 3 actores del ecosistema (deportistas/entrenadores/clubs).

const AUDIENCES = [
  {
    tint: 'var(--color-primary)',
    icon: 'profile',
    title: 'Para Deportistas',
    desc: 'Registra, planifica y conecta con la comunidad. Gratuito para siempre con el plan base.',
    cta: 'Crear cuenta gratis',
    href: '/register',
  },
  {
    tint: 'rgb(140,92,245)',
    icon: 'coach',
    title: 'Para Entrenadores',
    desc: 'Gestiona atletas, crea planes, factura desde la app. Train-Link te conecta con deportistas.',
    cta: 'Prueba Pro 14 días',
    href: '/register?role=coach',
  },
  {
    tint: 'rgb(15,184,130)',
    icon: 'team',
    title: 'Para Clubs y Centros',
    desc: 'Multi-usuario, KYB verificado, facturación centralizada, reportes ejecutivos.',
    cta: 'Solicitar demo',
    href: '/contact?intent=demo',
  },
];

export function Audiences() {
  return (
    <section className="bg-white py-24">
      <div className="mx-auto max-w-[1280px] px-14">
        <div className="mb-14 flex flex-col items-center gap-3 text-center">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-primary)]">
            Para cada actor del ecosistema
          </span>
          <h2
            className="max-w-[720px] font-[family-name:var(--font-display)] text-[44px] font-normal leading-[1.1] tracking-[-0.03em] text-[color:var(--color-text-strong)]"
            style={{ textTransform: 'var(--display-transform)' as 'none' }}
          >
            Hecho para cada actor del ecosistema
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-5">
          {AUDIENCES.map((a) => (
            <article
              key={a.title}
              className="flex flex-col gap-5 rounded-2xl border border-[color:var(--color-border)] bg-white p-7"
            >
              <span
                className="flex h-12 w-12 items-center justify-center rounded-xl"
                style={{ background: `${a.tint}1A`, color: a.tint }}
              >
                <Icon name={a.icon} size={22} />
              </span>
              <div>
                <h3 className="mb-1.5 text-[19px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                  {a.title}
                </h3>
                <p className="text-[14px] leading-[1.55] text-[color:var(--color-text-muted)]">
                  {a.desc}
                </p>
              </div>
              <Link href={a.href} className="mt-auto">
                <Button full variant="secondary" size="md">
                  {a.cta}
                </Button>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
