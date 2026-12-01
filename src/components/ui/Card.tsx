import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { HTMLMotionProps } from 'framer-motion';

export interface CardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children?: ReactNode;
  hover3d?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export function Card({
  children,
  hover3d = false,
  padding = 'md',
  className = '',
  ...props
}: CardProps) {
  return (
    <motion.div
      whileHover={
        hover3d
          ? {
              y: -4,
              rotateX: 1.5,
              rotateY: -1.5,
              transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] },
            }
          : undefined
      }
      style={hover3d ? { transformPerspective: 1000, transformStyle: 'preserve-3d' } : undefined}
      className={`rounded-2xl border border-slate-200/85 bg-white shadow-[var(--shadow-card)] transition-shadow duration-200 dark:border-[#1E3A5F] dark:bg-[#112240] ${
        hover3d ? 'hover:border-[#3B82F6]/35 hover:shadow-[var(--shadow-card-hover)] dark:hover:border-[#60A5FA]/40' : ''
      } ${PADDING_CLASSES[padding]} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}
