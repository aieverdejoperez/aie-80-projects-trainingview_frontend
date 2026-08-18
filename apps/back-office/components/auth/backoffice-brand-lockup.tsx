import type { ImgHTMLAttributes } from 'react';

export interface BackofficeBrandLockupProps extends ImgHTMLAttributes<HTMLImageElement> {
  wordmarkClassName?: string;
}

export function BackofficeBrandLockup({
  className,
  wordmarkClassName,
  ...props
}: BackofficeBrandLockupProps) {
  return (
    <span className={`inline-flex select-none items-center gap-2 ${className ?? ''}`.trim()}>
      <img
        src="/trainingview-logo.svg"
        alt={props.alt ?? 'TrainingView'}
        className="inline-block h-7 w-auto shrink-0"
        {...props}
      />
      <span
        aria-hidden="true"
        className={`font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-wordmark-size)] font-[number:var(--brand-v2-text-wordmark-weight)] italic leading-[var(--brand-v2-text-wordmark-line-height)] tracking-[var(--brand-v2-text-wordmark-letter-spacing)] text-[var(--brand-v2-color-text-primary)] ${wordmarkClassName ?? ''}`.trim()}
      >
        TRAININGVIEW
      </span>
    </span>
  );
}
