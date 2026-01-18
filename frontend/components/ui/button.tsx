import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', children, ...props }, ref) => {
    const baseClasses = cn(
      'inline-flex items-center justify-center rounded-md text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] disabled:opacity-50 disabled:pointer-events-none',
      {
        'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:opacity-90 active:scale-95': variant === 'default',
        'bg-[var(--color-destructive)] text-[var(--color-destructive-foreground)] hover:opacity-90 active:scale-95': variant === 'destructive',
        'border border-[var(--color-input)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-foreground)] active:scale-95': variant === 'outline',
        'bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] hover:opacity-80 active:scale-95': variant === 'secondary',
        'hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-foreground)] active:scale-95': variant === 'ghost',
        'underline-offset-4 hover:underline text-[var(--color-primary)]': variant === 'link',
        'h-10 py-2 px-4': size === 'default',
        'h-9 px-3 rounded-md': size === 'sm',
        'h-11 px-8 rounded-md': size === 'lg',
        'h-10 w-10': size === 'icon',
      },
      className,
    );

    return (
      <motion.button
        ref={ref}
        className={baseClasses}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 400, damping: 17 }}
        {...props}
      >
        {children}
      </motion.button>
    );
  },
);
Button.displayName = 'Button';

export { Button };

