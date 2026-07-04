// src/components/mesas/MesaCard.tsx

import React from 'react';
import { TouchableOpacity, View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Mesa, EstadoMesa } from '../../types';
import { useResponsive } from '../../hooks/useResponsive';

interface MesaCardProps {
  mesa:      Mesa;
  onPress:   (mesa: Mesa) => void;
  selected?: boolean;
}

// Máquina de estados: Libre → Ocupada → Sucia → Libre
const ESTADO_CONFIG: Record<EstadoMesa, {
  bg:     string;
  border: string;
  text:   string;
  icono:  string;
  label:  string;
}> = {
  'Libre': {
    bg:     '#F0FFF4',
    border: '#1E8449',
    text:   '#1E8449',
    icono:  'checkmark-circle',
    label:  'Libre',
  },
  'Ocupada': {
      bg:     '#FFF5F5',
      border: '#C0392B',
      text:   '#C0392B',
      icono:  'people',
      label:  'Ocupada',
  },
  'Sucia': {
    bg:     '#F9FAFB',
    border: '#9CA3AF',
    text:   '#6B7280',
    icono:  'trash-outline',
    label:  'Sucia',
  },
  'Reservada': {
    bg:     '#FEFCE8',
    border: '#B7950B',
    text:   '#B7950B',
    icono:  'calendar',
    label:  'Reservada',
  },
};

export function MesaCard({ mesa, onPress, selected = false }: MesaCardProps) {
  const { mesaCardSize, fontSize, isTablet } = useResponsive();

  const config = ESTADO_CONFIG[mesa.estado] ?? ESTADO_CONFIG['Libre'];

  return (
    <TouchableOpacity
      onPress={() => onPress(mesa)}
      activeOpacity={0.85}
      style={{
        width:            mesaCardSize,
        height:           mesaCardSize,
        backgroundColor:  config.bg,
        borderColor:      selected ? '#F39C12' : config.border,
        borderWidth:      selected ? 3 : 2,
        borderRadius:     16,
        alignItems:       'center',
        justifyContent:   'center',
        // Sombra leve cuando está seleccionada
        elevation:        selected ? 6 : 1,
        shadowColor:      '#000',
        shadowOffset:     { width: 0, height: selected ? 3 : 1 },
        shadowOpacity:    selected ? 0.15 : 0.06,
        shadowRadius:     selected ? 6 : 2,
      }}
    >
      {/* Nombre de la mesa */}
      <Text
        style={{
          color:      config.text,
          fontSize:   fontSize.base,
          fontWeight: 'bold',
          textAlign:  'center',
        }}
        numberOfLines={1}
      >
        {mesa.alias}
      </Text>

      {/* Ícono de estado */}
      <Ionicons
        name={config.icono as any}
        size={isTablet ? 28 : 22}
        color={config.text}
        style={{ marginVertical: 4 }}
      />

      {/* Mesero si está ocupada */}
      {mesa.estado === 'Ocupada' && mesa.mesero && (
        <Text
          style={{
            color:    '#6B7280',
            fontSize: fontSize.xs,
            textAlign: 'center',
            paddingHorizontal: 4,
          }}
          numberOfLines={1}
        >
          {mesa.mesero.split(' ')[0]}
        </Text>
      )}

      {/* Tiempo ocupada — rojo si pasa de 60 min
      {mesa.estado === 'Ocupada' && mesa.minutosOcupada != null && (
        <Text
          style={{
            color:      (mesa.minutosOcupada ?? 0) > 60 ? '#E74C3C' : '#9CA3AF',
            fontSize:   fontSize.xs,
            fontWeight: '600',
          }}
        >
          {mesa.minutosOcupada}m
        </Text>
      )}
         */}

      {/* Total visible si está ocupada y tiene cuenta
      {mesa.estado === 'Ocupada' && mesa.totalCuenta != null && (
        <Text
          style={{
            color:      config.text,
            fontSize:   fontSize.xs,
            fontWeight: '700',
          }}
        >
          ${mesa.totalCuenta.toLocaleString()}
        </Text>
      )}
        */}

      {/* Label de estado */}
      <Text
        style={{
          color:      config.text,
          fontSize:   fontSize.xs,
          fontWeight: '500',
        }}
      >
        {config.label}
      </Text>
    </TouchableOpacity>
  );
}