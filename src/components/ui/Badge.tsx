import { type ReactNode } from 'react';
import { Badge as ShadcnBadge } from '@/components/ui/primitives/badge';

type BadgeVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'
  | 'triage-red'
  | 'triage-orange'
  | 'triage-yellow'
  | 'triage-light-green'
  | 'triage-green';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-secondary text-secondary-foreground',
  success: 'bg-success-surface text-success',
  warning: 'bg-warning-surface text-warning',
  danger: 'bg-danger-surface text-danger',
  info: 'bg-info-surface text-info',
  neutral: 'bg-secondary text-muted-foreground',
  'triage-red': 'bg-triage-red-light text-triage-red',
  'triage-orange': 'bg-triage-orange-light text-triage-orange',
  'triage-yellow': 'bg-triage-yellow-light text-triage-yellow',
  'triage-light-green': 'bg-triage-light-green-light text-triage-light-green',
  'triage-green': 'bg-triage-green-light text-triage-green',
};

export function Badge({ variant = 'default', children, className = '' }: BadgeProps) {
  return (
    <ShadcnBadge variant="outline" className={`border-transparent ${variantClasses[variant]} ${className}`}>
      {children}
    </ShadcnBadge>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const statusMap: Record<string, BadgeVariant> = {
    active: 'success',
    available: 'success',
    approved: 'success',
    completed: 'success',
    arrived: 'success',
    suspended: 'danger',
    rejected: 'danger',
    cancelled: 'danger',
    unavailable: 'danger',
    pending: 'warning',
    maintenance: 'warning',
    awaiting_confirmation: 'warning',
    matching: 'warning',
    assessment_in_progress: 'warning',
    dispatched: 'info',
    in_transit: 'info',
    on_mission: 'info',
    hospital_confirmed: 'info',
    new: 'default',
  };
  const label = status.replace(/_/g, ' ').replace(/\b\w/g, (character) => character.toUpperCase());
  return <Badge variant={statusMap[status] || 'neutral'}>{label}</Badge>;
}
