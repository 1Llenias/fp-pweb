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
  h1: 'text-3xl font-bold tracking-tight text-white sm:text-4xl',
  h2: 'text-xl font-semibold tracking-tight text-white',
  h3: 'text-base font-semibold text-slate-100',
  body: 'text-sm leading-relaxed text-slate-200',
  muted: 'text-sm leading-relaxed text-slate-400',
  caption: 'text-xs text-slate-400',
};

export function Typography({ variant = 'body', as, className, children }: TypographyProps) {
  const Component = as ?? defaultTag[variant];
  return <Component className={cn(variantClasses[variant], className)}>{children}</Component>;
}
