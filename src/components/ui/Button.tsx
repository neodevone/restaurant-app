// src/components/ui/Button.tsx

import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  TouchableOpacityProps,
  View,
} from 'react-native';
import { useResponsive } from '../../hooks/useResponsive';

type VariantButton =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'ghost'
  | 'outline';

type SizeButton = 'sm' | 'md' | 'lg' | 'xl';

interface ButtonProps extends TouchableOpacityProps {
  label:       string;
  variant?:    VariantButton;
  size?:       SizeButton;
  loading?:    boolean;
  icon?:       React.ReactNode;
  iconRight?:  React.ReactNode;
  fullWidth?:  boolean;
}

const VARIANT_STYLES: Record<VariantButton, {
  container: string;
  text: string;
}> = {
  primary:   { container: 'bg-primary',   text: 'text-white' },
  secondary: { container: 'bg-secondary', text: 'text-white' },
  success:   { container: 'bg-success',   text: 'text-white' },
  danger:    { container: 'bg-danger',    text: 'text-white' },
  warning:   { container: 'bg-warning',   text: 'text-white' },
  ghost:     { container: 'bg-neutral',   text: 'text-dark'  },
  outline:   { container: 'bg-transparent border-2 border-primary', text: 'text-primary' },
};

const SIZE_STYLES: Record<SizeButton, {
  container: string;
  text: string;
}> = {
  sm: { container: 'px-3 py-2 rounded-lg',    text: 'text-sm'  },
  md: { container: 'px-5 py-3 rounded-xl',    text: 'text-base'},
  lg: { container: 'px-7 py-4 rounded-xl',    text: 'text-lg'  },
  xl: { container: 'px-10 py-5 rounded-2xl',  text: 'text-xl'  },
};

export function Button({
  label,
  variant   = 'primary',
  size      = 'md',
  loading   = false,
  icon,
  iconRight,
  fullWidth = false,
  disabled,
  ...props
}: ButtonProps) {
  const { isTablet } = useResponsive();

  const variantStyle = VARIANT_STYLES[variant];
  const sizeStyle    = SIZE_STYLES[isTablet && size === 'md' ? 'lg' : size];
  const isDisabled   = disabled || loading;

  return (
    <TouchableOpacity
      className={`
        ${variantStyle.container}
        ${sizeStyle.container}
        ${fullWidth ? 'w-full' : ''}
        ${isDisabled ? 'opacity-50' : 'opacity-100'}
        flex-row items-center justify-center gap-2
      `}
      disabled={isDisabled}
      activeOpacity={0.8}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color="white" size="small" />
      ) : (
        <>
          {icon && <View>{icon}</View>}
          <Text className={`
            ${variantStyle.text}
            ${sizeStyle.text}
            font-semibold text-center
          `}>
            {label}
          </Text>
          {iconRight && <View>{iconRight}</View>}
        </>
      )}
    </TouchableOpacity>
  );
}