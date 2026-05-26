// Atomic primitives — the smallest UI building blocks. Every higher-level
// component composes from this layer. See shared/design/DESIGN.md §2.

export { Button } from './button';
export type { ButtonProps, ButtonVariant, ButtonSize } from './button';

export { Spinner } from './spinner';

export { Input } from './input';
export type { InputProps } from './input';

export { Checkbox } from './checkbox';
export type { CheckboxProps } from './checkbox';

export { Label } from './label';
export type { LabelProps } from './label';

export { Text, Heading } from './text';
export type { TextProps } from './text';

export { Card, CardHeader, CardTitle, CardDescription, CardBody, CardFooter } from './card';
export type { CardProps } from './card';

export { Alert } from './alert';
export type { AlertProps, AlertTone } from './alert';

export { OtpInput } from './otp-input';
export type { OtpInputProps } from './otp-input';

export { SocialButton } from './social-button';
export type { SocialButtonProps, SocialProvider } from './social-button';
