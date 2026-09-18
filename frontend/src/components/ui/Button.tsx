'use client';

import React from 'react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'destructive' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'start' | 'end';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      icon,
      iconPosition = 'start',
      children,
      disabled,
      ...props
    },
    ref,
  ) => {
    const variantStyles = {
      primary:
        'bg-brand-600 hover:bg-brand-700 text-white shadow-sm shadow-brand-500/25 border border-transparent focus:ring-brand-500',
      secondary:
        'bg-slate-100 hover:bg-slate-200/80 text-slate-800 border border-slate-200/60 focus:ring-slate-400',
      destructive:
        'bg-rose-600 hover:bg-rose-700 text-white shadow-sm shadow-rose-500/25 border border-transparent focus:ring-rose-500',
      outline:
        'border border-slate-300 hover:bg-slate-50 text-slate-700 focus:ring-slate-400 bg-white',
      ghost:
        'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent focus:ring-slate-400',
    }[variant];

    const sizeStyles = {
      sm: 'px-2.5 py-1.5 text-xs rounded-lg gap-1.5 min-h-[32px]',
      md: 'px-4 py-2 text-sm rounded-xl gap-2 min-h-[40px]',
      lg: 'px-5 py-2.5 text-base rounded-xl gap-2.5 min-h-[46px]',
    }[size];

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center font-semibold transition-all duration-150 select-none cursor-pointer',
          'focus:outline-hidden focus:ring-2 focus:ring-offset-2',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98]',
          variantStyles,
          sizeStyles,
          className,
        )}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-current shrink-0" />
            <span>{children}</span>
          </>
        ) : (
          <>
            {icon && iconPosition === 'start' && <span className="shrink-0">{icon}</span>}
            {children}
            {icon && iconPosition === 'end' && <span className="shrink-0">{icon}</span>}
          </>
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';
