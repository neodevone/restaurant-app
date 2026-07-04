// src/components/kds/Semaforo.tsx

import React, { useEffect, useRef } from 'react';
import { View, Text, Animated } from 'react-native';
import { Semaforo as SemaforoType } from '../../types';
import { useResponsive } from '../../hooks/useResponsive';
import { CONFIG } from '../../constants/config';

interface SemaforoProps {
  semaforo:  SemaforoType;
  segundos:  number;
  minutos:   number;
  size?:     'sm' | 'md' | 'lg';
}

// Formatea segundos → MM:SS
function formatTiempo(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function SemaforoReloj({
  semaforo,
  segundos,
  minutos,
  size = 'md',
}: SemaforoProps) {
  const { isTablet } = useResponsive();

  // Pulso animado para las alertas rojas
  const pulso = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (semaforo === 'ROJO') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulso, {
            toValue:         1.06,
            duration:        600,
            useNativeDriver: true,
          }),
          Animated.timing(pulso, {
            toValue:         1,
            duration:        600,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulso.setValue(1);
    }
  }, [semaforo]);

  const config = {
    VERDE: {
      bg:        'bg-green-900',
      border:    'border-success',
      textColor: '#1E8449',
      label:     'En tiempo',
    },
    AMARILLO: {
      bg:        'bg-yellow-900',
      border:    'border-warning',
      textColor: '#B7950B',
      label:     '¡Apurarse!',
    },
    ROJO: {
      bg:        'bg-red-900',
      border:    'border-danger',
      textColor: '#922B21',
      label:     '⚠️ Demorado',
    },
  };

  const sizes = {
    sm: { container: 'px-3 py-2', tiempo: 20, label: 10 },
    md: { container: 'px-4 py-3', tiempo: 28, label: 11 },
    lg: { container: 'px-6 py-4', tiempo: 36, label: 13 },
  };

  const c = config[semaforo];
  const s = sizes[size];

  return (
    <Animated.View
      style={{ transform: [{ scale: pulso }] }}
      className={`
        ${c.bg} ${c.border}
        border-2 rounded-xl
        ${s.container}
        items-center
      `}
    >
      <Text
        style={{
          fontSize:   s.tiempo,
          color:      c.textColor,
          fontWeight: 'bold',
          fontVariant: ['tabular-nums'],
        }}
      >
        {formatTiempo(segundos)}
      </Text>
      <Text
        style={{
          fontSize:  s.label,
          color:     c.textColor,
          fontWeight: '600',
        }}
      >
        {c.label}
      </Text>
    </Animated.View>
  );
}