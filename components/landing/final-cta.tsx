import Link from 'next/link';
import { Button } from '@/components/ui/button';

// CMP-R001.C001-LND-FinalCTA — dark hero closing CTA.

export function FinalCta() {
  return (
    <section className="bg-[color:var(--color-primary-deep)] py-24 text-white">
      <div className="mx-auto flex max-w-[1280px] flex-col items-center gap-6 px-14 text-center">
        <h2
          className="max-w-[720px] font-[family-name:var(--font-display)] text-[44px] font-normal leading-[1.1] tracking-[-0.03em] text-white"
          style={{ textTransform: 'var(--display-transform)' as 'none' }}
        >
          Empieza a entrenar de forma inteligente hoy
        </h2>
        <p className="max-w-[520px] text-[15px] leading-[1.6] text-white/80">
          Únete a la beta. Sin tarjeta, sin compromiso, cancela cuando quieras.
        </p>
        <div className="flex items-center gap-3">
          <Link href="/register">
            <Button
              size="lg"
              className="bg-[color:var(--color-training)] text-white hover:brightness-110"
            >
              Empieza prueba gratis
            </Button>
          </Link>
          <Link href="/contact?intent=demo">
            <Button
              size="lg"
              variant="secondary"
              className="border-white/30 bg-white/10 text-white hover:bg-white/20"
            >
              Solicitar demo
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
