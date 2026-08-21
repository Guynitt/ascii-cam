'use client';

import type { ButtonHTMLAttributes } from 'react';

type Variant = 'default' | 'ghost' | 'accent';

const VARIANTS: Record<Variant, string> = {
  default:
    'border-line-strong bg-raised text-fg hover:border-fg/40 hover:bg-[#1d1d21] disabled:hover:border-line-strong disabled:hover:bg-raised',
  ghost:
    'border-transparent bg-transparent text-muted hover:border-line-strong hover:text-fg disabled:hover:border-transparent disabled:hover:text-muted',
  accent:
    'border-fg bg-fg text-shell hover:bg-white disabled:hover:bg-fg',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = 'default', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex h-7 items-center justify-center gap-2 rounded-xs border px-3 text-[10px] font-medium tracking-[0.09em] uppercase transition-colors duration-100 disabled:cursor-not-allowed disabled:opacity-35 ${VARIANTS[variant]} ${className}`}
    />
  );
}
