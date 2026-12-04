import React from 'react';
import { formatRmAmount } from '../utils/rentalMath';

interface RentalRatePriceProps {
  dailyRate: number | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<RentalRatePriceProps['size']>, { amount: string; suffix: string; fallback: string }> = {
  sm: {
    amount: 'text-sm',
    suffix: 'text-[11px]',
    fallback: 'text-xs',
  },
  md: {
    amount: 'text-base',
    suffix: 'text-xs',
    fallback: 'text-xs',
  },
  lg: {
    amount: 'text-xl',
    suffix: 'text-xs',
    fallback: 'text-sm',
  },
  xl: {
    amount: 'text-3xl',
    suffix: 'text-sm',
    fallback: 'text-lg',
  },
};

export function RentalRatePrice({
  dailyRate,
  size = 'md',
  className = '',
}: RentalRatePriceProps) {
  const styles = SIZE_CLASSES[size];

  if (dailyRate === null || dailyRate === undefined || Number.isNaN(dailyRate)) {
    return (
      <span
        className={`font-medium whitespace-nowrap ${styles.fallback} ${className}`}
        style={{ color: 'var(--rw-primary)' }}
      >
        Rate on Enquiry
      </span>
    );
  }

  return (
    <span className={`inline-block whitespace-nowrap ${className}`}>
      <span
        className={`font-mono-tabular font-semibold tracking-tight ${styles.amount}`}
        style={{ color: 'var(--rw-primary)' }}
      >
        {formatRmAmount(dailyRate)}
      </span>
      {' '}
      <span
        className={`font-medium ${styles.suffix}`}
        style={{ color: 'var(--rw-text-muted)' }}
      >
        / Per Day
      </span>
    </span>
  );
}
