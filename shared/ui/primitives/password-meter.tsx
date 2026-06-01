// PasswordMeter v2 — indicador de fuerza de password con 4 barras + texto helper.
//
// Branding v2 (sistema plano):
//   - Track: var(--brand-v2-color-surface-muted) #f5f3f3
//   - Activo: var(--brand-v2-color-primary) #ccff00 (lima)
//   - Texto helper: --brand-v2-text-meter-helper (Hanken Grotesk 11.5 / weight 600)
//   - Pill radius en cada barra (rounded-full)
//   - Cero sombras
//
// Accesibilidad:
//   - role="meter" (estado de magnitud fija — fuerza del password) con aria-valuemin/max/now
//     en escala 0..4. role="meter" no es interactivo y NO requiere foco de teclado.
//   - aria-label legible ("Fuerza de contraseña") + aria-valuetext con el label visible.

import { type VariantProps, cva } from 'class-variance-authority';

import { cn } from '@/shared/utils/cn';

export type PasswordStrength = 'weak' | 'fair' | 'good' | 'strong';

const STRENGTH_VALUE: Record<PasswordStrength, number> = {
  weak: 1,
  fair: 2,
  good: 3,
  strong: 4,
};

const STRENGTH_LABEL: Record<PasswordStrength, string> = {
  weak: 'Débil',
  fair: 'Aceptable',
  good: 'Buena',
  strong: 'Fuerte',
};

// Wrapper variants (estado afecta principalmente al texto helper).
const meterRootVariants = cva('flex w-full flex-col gap-1.5', {
  variants: {
    variant: {
      weak: '',
      fair: '',
      good: '',
      strong: '',
    },
  },
  defaultVariants: {
    variant: 'weak',
  },
});

export interface PasswordMeterProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role'>,
    VariantProps<typeof meterRootVariants> {
  /** Nivel de fuerza. Mapea a 4 barras activas. */
  strength: PasswordStrength;
  /** Override del texto helper visible. Default = label español del nivel. */
  label?: string;
  /** Oculta la fila de texto helper (solo barras). */
  hideLabel?: boolean;
  /** aria-label del meter. Default = "Fuerza de contraseña". */
  'aria-label'?: string;
}

export function PasswordMeter({
  strength,
  label,
  hideLabel = false,
  className,
  'aria-label': ariaLabel = 'Fuerza de contraseña',
  ...rest
}: PasswordMeterProps) {
  const activeCount = STRENGTH_VALUE[strength];
  const visibleLabel = label ?? STRENGTH_LABEL[strength];

  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={4}
      aria-valuenow={activeCount}
      aria-valuetext={visibleLabel}
      aria-label={ariaLabel}
      data-strength={strength}
      className={cn(meterRootVariants({ variant: strength }), className)}
      {...rest}
    >
      <div className="flex w-full gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => {
          const active = i < activeCount;
          return (
            <span
              key={i}
              data-active={active}
              className="h-1 flex-1 rounded-full"
              style={{
                backgroundColor: active
                  ? 'var(--brand-v2-color-primary)'
                  : 'var(--brand-v2-color-surface-muted)',
              }}
            />
          );
        })}
      </div>
      {!hideLabel && (
        <span
          className="font-body-v2 text-[11.5px] font-semibold leading-none"
          style={{ color: 'var(--brand-v2-color-text-secondary)' }}
        >
          {visibleLabel}
        </span>
      )}
    </div>
  );
}
