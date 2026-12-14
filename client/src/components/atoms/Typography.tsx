import type { ElementType, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type TextVariant = 'h1' | 'h2' | 'h3' | 'body' | 'muted' | 'caption';

export interface TypographyProps {
  variant?: TextVariant;
  as?: ElementType;
  className?: string;
  children: ReactNode;
}

const defaultTag: Record<TextVariant, ElementType> = {
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  body: 'p',
  muted: 'p',
  caption: 'span',
};

const variantClasses: Record<TextVariant, string> = {
  h1: 'text-3xl font-extrabold tracking-tight text-[#0F4CB8] sm:text-4xl',
  h2: 'text-xl font-bold tracking-tight text-[#0F4CB8]',
  h3: 'text-base font-bold text-slate-800',
  body: 'text-sm leading-relaxed text-slate-700',
  muted: 'text-sm leading-relaxed text-slate-500',
  caption: 'text-xs text-slate-500',
};

export function Typography({ variant = 'body', as, className, children }: TypographyProps) {
  const Component = as ?? defaultTag[variant];
  return <Component className={cn(variantClasses[variant], className)}>{children}</Component>;
}
