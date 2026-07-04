// src/components/ui/Card.tsx

import React from 'react';
import { View, ViewProps } from 'react-native';

type CardVariant = 'default' | 'elevated' | 'outlined' | 'flat';

interface CardProps extends ViewProps {
  children:  React.ReactNode;
  variant?:  CardVariant;
  padding?:  'none' | 'sm' | 'md' | 'lg';
  className?: string;
}

const VARIANT_STYLES: Record<CardVariant, string> = {
  default:  'bg-white rounded-2xl shadow-md',
  elevated: 'bg-white rounded-2xl shadow-xl',
  outlined: 'bg-white rounded-2xl border border-gray-200',
  flat:     'bg-neutral rounded-2xl',
};

const PADDING_STYLES = {
  none: '',
  sm:   'p-3',
  md:   'p-4',
  lg:   'p-6',
};

export function Card({
  children,
  variant = 'default',
  padding = 'md',
  className = '',
  ...props
}: CardProps) {
  return (
    <View
      className={`
        ${VARIANT_STYLES[variant]}
        ${PADDING_STYLES[padding]}
        ${className}
      `}
      {...props}
    >
      {children}
    </View>
  );
}