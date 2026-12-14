import type { ReactNode } from 'react';
import { Typography } from '@/components/atoms';

export interface FormFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

export function FormField({ label, htmlFor, error, hint, children }: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-xs font-bold uppercase tracking-wider text-slate-500">
        {label}
      </label>
      {children}
      {error ? (
        <Typography variant="caption" as="p" className="font-medium text-rose-600">
          {error}
        </Typography>
      ) : hint ? (
        <Typography variant="caption" as="p">
          {hint}
        </Typography>
      ) : null}
    </div>
  );
}
