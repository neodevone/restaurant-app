// src/components/ui/Badge.tsx

import React from 'react';
import { View, Text } from 'react-native';

type BadgeVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'primary'
  | 'secondary'
  | 'neutral';

type BadgeSize = 'sm' | 'md' | 'lg';

interface BadgeProps {
  label:     string;
  variant?:  BadgeVariant;
  size?:     BadgeSize;
  dot?:      boolean;
  className?: string;
}

const VARIANT_STYLES: Record<BadgeVariant, { container: string; text: string }> = {
  success:   { container: 'bg-green-100',  text: 'text-success'   },
  warning:   { container: 'bg-yellow-100', text: 'text-warning'   },
  danger:    { container: 'bg-red-100',    text: 'text-danger'    },
  primary:   { container: 'bg-blue-100',   text: 'text-primary'   },
  secondary: { container: 'bg-blue-50',    text: 'text-secondary' },
  neutral:   { container: 'bg-gray-100',   text: 'text-gray-600'  },
};

const SIZE_STYLES: Record<BadgeSize, { container: string; text: string }> = {
  sm: { container: 'px-2 py-0.5 rounded-md', text: 'text-xs' },
  md: { container: 'px-3 py-1   rounded-lg', text: 'text-sm' },
  lg: { container: 'px-4 py-1.5 rounded-xl', text: 'text-base' },
};

// Mapa de variante → color del dot
const DOT_COLORS: Record<BadgeVariant, string> = {
  success:   'bg-success',
  warning:   'bg-warning',
  danger:    'bg-danger',
  primary:   'bg-primary',
  secondary: 'bg-secondary',
  neutral:   'bg-gray-400',
};

export function Badge({
  label,
  variant = 'neutral',
  size    = 'md',
  dot     = false,
}: BadgeProps) {
  const variantStyle = VARIANT_STYLES[variant];
  const sizeStyle    = SIZE_STYLES[size];

  if (dot) {
    return (
      <View className="flex-row items-center gap-1.5">
        <View className={`w-2 h-2 rounded-full ${DOT_COLORS[variant]}`} />
        <Text className={`${variantStyle.text} ${sizeStyle.text} font-medium`}>
          {label}
        </Text>
      </View>
    );
  }

  return (
    <View className={`
      ${variantStyle.container}
      ${sizeStyle.container}
      self-start
    `}>
      <Text className={`
        ${variantStyle.text}
        ${sizeStyle.text}
        font-semibold
      `}>
        {label}
      </Text>
    </View>
  );
}

// Badge especial para el semáforo del KDS
export function SemaforoBadge({
  semaforo,
  minutos,
}: {
  semaforo: 'VERDE' | 'AMARILLO' | 'ROJO';
  minutos:  number;
}) {
  const config = {
    VERDE:    { variant: 'success'  as BadgeVariant, label: `${minutos}m ✓`  },
    AMARILLO: { variant: 'warning'  as BadgeVariant, label: `${minutos}m ⚡` },
    ROJO:     { variant: 'danger'   as BadgeVariant, label: `${minutos}m ⚠️` },
  };

  const { variant, label } = config[semaforo];

  return <Badge label={label} variant={variant} size="lg" dot />;
}