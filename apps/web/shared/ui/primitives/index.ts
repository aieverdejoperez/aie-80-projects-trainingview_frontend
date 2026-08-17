// Atomic primitives — the smallest UI building blocks. Every higher-level
// component composes from this layer. See shared/design/DESIGN.md §2.

export { Button } from './button';
export type { ButtonProps, ButtonVariant, ButtonSize } from './button';

export { Spinner } from './spinner';

export { Skeleton } from './skeleton';
export { AutoSkeleton } from './auto-skeleton';
export type { AutoSkeletonProps } from './auto-skeleton';

export { Input } from './input';
export type { InputProps } from './input';

export { Checkbox } from './checkbox';
export type { CheckboxProps } from './checkbox';

export { Label } from './label';
export type { LabelProps } from './label';

export { Text, Heading } from './text';
export type { TextProps } from './text';

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardBody,
  CardFooter,
} from './card';
export type { CardProps } from './card';

export { Alert } from './alert';
export type { AlertProps, AlertTone } from './alert';

export { OtpInput } from './otp-input';
export type { OtpInputProps } from './otp-input';

export { SocialButton } from './social-button';
export type { SocialButtonProps, SocialProvider } from './social-button';

export { PasswordMeter } from './password-meter';
export type { PasswordMeterProps, PasswordStrength } from './password-meter';

export { AccentLine } from './accent-line';
export type { AccentLineProps } from './accent-line';

export { Pill } from './pill';
export type { PillProps } from './pill';

export { BrandBadge } from './brand-badge';
export type { BrandBadgeProps } from './brand-badge';

export { BrandLogo } from './brand-logo';
export type { BrandLogoProps } from './brand-logo';

export { BrandLockup } from './brand-lockup';
export type { BrandLockupProps } from './brand-lockup';

export { ProgressHint } from './progress-hint';
export type { ProgressHintProps } from './progress-hint';

export { SectionShell, Eyebrow, SectionHeader } from './section';
export type {
  SectionShellProps,
  EyebrowProps,
  SectionHeaderProps,
} from './section';

export { SportGlyph, SPORT_GLYPH_NAMES } from './sport-glyph';
export type { SportGlyphProps, SportGlyphName } from './sport-glyph';

// La cajita de una sesión y la columna del día que la contiene. Compartidas entre el
// calendario de programación y la semana de la ficha del atleta: son la misma cosa y la
// regla B1 impide que una feature se la pida a la otra.
export { SessionCard, getSessionCardStyle } from './session-card';
export type {
  SessionCardProps,
  SessionCardVM,
  SessionCardStyle,
  SessionCardStatus,
  SessionCardDensity,
} from './session-card';

export { SessionDayColumn } from './session-day-column';
export type { SessionDayColumnProps } from './session-day-column';

export { ZoneBadge, getZoneColorInfo } from './zone-badge';
export type { ZoneCode, ZoneColorInfo } from './zone-badge';
export * from './sport-tile';
