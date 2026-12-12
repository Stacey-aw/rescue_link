import {
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
  type SelectHTMLAttributes,
  type ReactNode,
  forwardRef,
} from 'react';
import { cn } from '@/lib/utils';
import { Input as ShadcnInput } from '@/components/ui/primitives/input';
import { Textarea as ShadcnTextarea } from '@/components/ui/primitives/textarea';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  suffix?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, suffix, className = '', id, ...props }, ref) => (
    <div className="w-full">
      {label && <label className="label" htmlFor={id}>{label}</label>}
      <div className="relative">
        <ShadcnInput
          ref={ref}
          id={id}
          aria-invalid={Boolean(error) || props['aria-invalid']}
          className={cn(error && 'border-destructive focus-visible:ring-destructive/20', suffix && 'pr-12', className)}
          {...props}
        />
        {suffix && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{suffix}</span>}
      </div>
      {error && <p className="mt-2 text-xs text-danger" role="alert">{error}</p>}
      {hint && !error && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
    </div>
  ),
);
Input.displayName = 'Input';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, className = '', id, ...props }, ref) => (
    <div className="w-full">
      {label && <label className="label" htmlFor={id}>{label}</label>}
      <ShadcnTextarea
        ref={ref}
        id={id}
        aria-invalid={Boolean(error) || props['aria-invalid']}
        className={cn(error && 'border-destructive focus-visible:ring-destructive/20', className)}
        {...props}
      />
      {error && <p className="mt-2 text-xs text-danger" role="alert">{error}</p>}
    </div>
  ),
);
Textarea.displayName = 'Textarea';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  children: ReactNode;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, className = '', id, children, ...props }, ref) => (
    <div className="w-full">
      {label && <label className="label" htmlFor={id}>{label}</label>}
      <select
        ref={ref}
        id={id}
        className={cn(
          'min-h-12 w-full rounded-xl border border-input bg-secondary px-4 py-3 text-sm text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-destructive',
          className,
        )}
        aria-invalid={Boolean(error) || props['aria-invalid']}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-2 text-xs text-danger" role="alert">{error}</p>}
    </div>
  ),
);
Select.displayName = 'Select';
