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
        'bg-brand-700 hover:bg-brand-800 text-white shadow-sm shadow-brand-950/15 border border-transparent focus:ring-brand-600',
      secondary:
        'bg-[#EEF2EA] hover:bg-[#E2ECE5] text-[#26332C] border border-[#DDE4DC] focus:ring-[#7FA68F]',
      destructive:
        'bg-[#B85C5C] hover:bg-[#9E4545] text-white shadow-sm shadow-red-950/15 border border-transparent focus:ring-[#B85C5C]',
      outline:
        'border border-[#DDE4DC] hover:bg-[#FAFBF7] text-[#26332C] focus:ring-brand-600 bg-white',
      ghost:
        'text-[#46534B] hover:bg-[#EEF2EA] hover:text-[#26332C] border border-transparent focus:ring-brand-600',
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
