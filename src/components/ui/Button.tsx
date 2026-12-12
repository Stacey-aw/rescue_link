import { type ReactNode, type ButtonHTMLAttributes } from 'react';
import { Button as ShadcnButton } from '@/components/ui/primitives/button';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}

const variantMap = {
  primary: 'default',
  secondary: 'outline',
  ghost: 'ghost',
  danger: 'destructive',
} as const;

const sizeMap = {
  sm: 'sm',
  md: 'default',
  lg: 'lg',
} as const;

export function Button({ variant = 'primary', size = 'md', className = '', children, ...props }: ButtonProps) {
  return (
    <ShadcnButton variant={variantMap[variant]} size={sizeMap[size]} className={className} {...props}>
      {children}
    </ShadcnButton>
  );
}
