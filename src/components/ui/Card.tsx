import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import {
  Card as ShadcnCard,
  CardContent,
  CardHeader as ShadcnCardHeader,
  CardTitle as ShadcnCardTitle,
} from '@/components/ui/primitives/card';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}

export function Card({ children, className = '', hover = false }: CardProps) {
  return (
    <ShadcnCard className={cn('gap-0', hover && 'transition-shadow duration-200 hover:shadow-popover', className)}>
      {children}
    </ShadcnCard>
  );
}

export function CardHeader({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <ShadcnCardHeader className={cn('border-b border-border', className)}>{children}</ShadcnCardHeader>;
}

export function CardBody({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <CardContent className={className}>{children}</CardContent>;
}

export function CardTitle({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <ShadcnCardTitle className={className}>{children}</ShadcnCardTitle>;
}
