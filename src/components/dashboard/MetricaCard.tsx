// src/components/dashboard/MetricaCard.tsx

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../hooks/useResponsive';

interface MetricaCardProps {
  titulo:      string;
  valor:       string | number;
  subtitulo?:  string;
  icono:       string;
  color:       'primary' | 'success' | 'warning' | 'danger' | 'secondary';
  tendencia?:  'up' | 'down' | 'neutral';
  onPress?:    () => void;
}

const COLOR_CONFIG = {
  primary:   {
    bg:     'bg-blue-50',
    icon:   'bg-primary',
    text:   'text-primary',
    border: 'border-primary/20',
  },
  success:   {
    bg:     'bg-green-50',
    icon:   'bg-success',
    text:   'text-success',
    border: 'border-success/20',
  },
  warning:   {
    bg:     'bg-yellow-50',
    icon:   'bg-warning',
    text:   'text-warning',
    border: 'border-warning/20',
  },
  danger:    {
    bg:     'bg-red-50',
    icon:   'bg-danger',
    text:   'text-danger',
    border: 'border-danger/20',
  },
  secondary: {
    bg:     'bg-blue-50',
    icon:   'bg-secondary',
    text:   'text-secondary',
    border: 'border-secondary/20',
  },
};

export function MetricaCard({
  titulo,
  valor,
  subtitulo,
  icono,
  color,
  tendencia,
  onPress,
}: MetricaCardProps) {
  const { isTablet, fontSize } = useResponsive();
  const c = COLOR_CONFIG[color];

  const Wrapper = onPress ? TouchableOpacity : View;

  return (
    <Wrapper
      onPress={onPress}
      activeOpacity={0.85}
      className={`
        ${c.bg} ${c.border}
        border rounded-2xl p-4 flex-1
      `}
    >
      {/* Ícono + tendencia */}
      <View className="flex-row items-start justify-between mb-3">
        <View className={`${c.icon} w-11 h-11 rounded-xl
                          items-center justify-center`}>
          <Text style={{ fontSize: isTablet ? 22 : 18 }}>{icono}</Text>
        </View>

        {tendencia && tendencia !== 'neutral' && (
          <View className={`flex-row items-center gap-1 px-2 py-1 rounded-lg ${
            tendencia === 'up'
              ? 'bg-success/20'
              : 'bg-danger/20'
          }`}>
            <Ionicons
              name={tendencia === 'up'
                ? 'trending-up'
                : 'trending-down'
              }
              size={12}
              color={tendencia === 'up' ? '#1E8449' : '#922B21'}
            />
            <Text
              className={tendencia === 'up'
                ? 'text-success'
                : 'text-danger'
              }
              style={{ fontSize: fontSize.xs }}
            >
              {tendencia === 'up' ? 'Subiendo' : 'Bajando'}
            </Text>
          </View>
        )}
      </View>

      {/* Valor principal */}
      <Text
        className={`${c.text} font-bold`}
        style={{ fontSize: isTablet ? fontSize.xxl : fontSize.xl }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {valor}
      </Text>

      {/* Título */}
      <Text
        className="text-dark font-semibold mt-0.5"
        style={{ fontSize: fontSize.sm }}
      >
        {titulo}
      </Text>

      {/* Subtítulo */}
      {subtitulo && (
        <Text
          className="text-gray-400 mt-0.5"
          style={{ fontSize: fontSize.xs }}
          numberOfLines={1}
        >
          {subtitulo}
        </Text>
      )}
    </Wrapper>
  );
}