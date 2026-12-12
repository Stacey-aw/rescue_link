import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/primitives/card';
import { Skeleton as ShadcnSkeleton } from '@/components/ui/primitives/skeleton';
import { Button } from '@/components/ui/primitives/button';
import { PageIllustration } from '@/components/ui/PageIllustration';
import homeIllustration from '@/assets/homepage.svg';
import errorsIllustration from '@/assets/errors.svg';

export function LoadingSpinner({ size = 24, className = '' }: { size?: number; className?: string }) {
  return <Loader2 size={size} className={`animate-spin text-primary ${className}`} aria-label="Loading" />;
}

export function LoadingCard({ lines = 4 }: { lines?: number }) {
  return (
    <Card>
      <CardContent className="space-y-4">
        {Array.from({ length: lines }).map((_, index) => (
          <ShadcnSkeleton key={index} className={`h-4 ${index === 0 ? 'w-3/4' : index === lines - 1 ? 'w-1/2' : 'w-full'}`} />
        ))}
      </CardContent>
    </Card>
  );
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <PageIllustration
        src={homeIllustration}
        alt=""
        aria-hidden="true"
        variant="swell"
        tone="auxiliary"
        containerClassName="mb-6 w-full max-w-48"
      />
      <h3 className="text-base font-semibold leading-6">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-5 text-muted-foreground">{message}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  title = 'Something went wrong.',
  description = "We couldn't load this. Try again.",
}: {
  message: string;
  onRetry?: () => void;
  title?: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <PageIllustration
        src={errorsIllustration}
        alt=""
        aria-hidden="true"
        variant="petal"
        tone="accent"
        containerClassName="mb-6 w-full max-w-48"
      />
      <h3 className="text-[length:var(--type-h3-size)] font-semibold leading-[var(--type-h3-line)]">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-5 text-muted-foreground">{description}</p>
      {message && <p className="mt-2 max-w-lg text-xs leading-4 text-muted-foreground" role="alert">{message}</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={onRetry || (() => window.location.reload())}>Try Again</Button>
        <Button variant="outline" asChild><Link to="/">Go Home</Link></Button>
      </div>
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <ShadcnSkeleton className={className} />;
}

export function KPICard({
  label,
  value,
  icon,
  trend,
  color = 'navy',
  plainIcon = false,
  className = '',
}: {
  label: string;
  value: string | number;
  icon: ReactNode;
  trend?: string;
  color?: 'navy' | 'accent' | 'success' | 'warning' | 'danger';
  plainIcon?: boolean;
  className?: string;
}) {
  const colorMap = {
    navy: 'bg-secondary text-foreground',
    accent: 'bg-accent text-accent-foreground',
    success: 'bg-success-surface text-success',
    warning: 'bg-warning-surface text-warning',
    danger: 'bg-danger-surface text-danger',
  };
  return (
    <Card className={`min-h-36 ${plainIcon ? 'border-border shadow-card transition-colors duration-200' : 'transition-shadow duration-200 hover:shadow-popover'} ${className}`}>
      <CardContent className="flex h-full items-start justify-between gap-4 p-6">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-[length:var(--type-h2-size)] font-bold leading-[var(--type-h2-line)] tabular-nums">{value}</p>
          {trend && <p className="mt-2 text-xs leading-4 text-muted-foreground">{trend}</p>}
        </div>
        {plainIcon
          ? <span className="shrink-0 text-muted-foreground [&_svg]:size-5">{icon}</span>
          : <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${colorMap[color]}`}>{icon}</div>}
      </CardContent>
    </Card>
  );
}
