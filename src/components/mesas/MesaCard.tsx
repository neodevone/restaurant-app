// src/components/mesas/MesaCard.tsx

import React from 'react';
import { TouchableOpacity, View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Mesa, EstadoServicio } from '../../types';
import { useResponsive } from '../../hooks/useResponsive';

interface MesaCardProps {
  mesa:      Mesa;
  onPress:   (mesa: Mesa) => void;
  selected?: boolean;
}

// ══════════════════════════════════════════════════════
//  ESTADO DE SERVICIO
//
//    Verde   → libre
//    Naranja → pedido tomado, falta entregarlo en la mesa
//    Rojo    → entregado; la mesa está comiendo y ya se puede cobrar
//
//  El rojo NO es alarma: es "ocupada". La demora se avisa aparte,
//  con el reloj en rojo dentro de la tarjeta naranja.
// ══════════════════════════════════════════════════════
const SERVICIO_CONFIG: Record<EstadoServicio, {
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
  'Tomado': {
    bg:     '#FFF7ED',
    border: '#E67E22',
    text:   '#B45309',
    icono:  'time',
    label:  'Sin entregar',
  },
  'Entregado': {
    bg:     '#FFF5F5',
    border: '#C0392B',
    text:   '#C0392B',
    icono:  'restaurant',
    label:  'Entregado',
  },
};

const ROJO_ALERTA = '#DC2626';

export function MesaCard({ mesa, onPress, selected = false }: MesaCardProps) {
  const { mesaCardSize, fontSize, isTablet } = useResponsive();

  // Si el backend todavía no manda estadoServicio (versión vieja),
  // se deduce del estado de la mesa para no dejar la tarjeta en blanco.
  const servicio: EstadoServicio =
    mesa.estadoServicio ??
    (mesa.pedidoID ? 'Entregado' : 'Libre');

  const config = SERVICIO_CONFIG[servicio] ?? SERVICIO_CONFIG['Libre'];
  const demorado = !!mesa.demorado;

  return (
    <TouchableOpacity
      onPress={() => onPress(mesa)}
      activeOpacity={0.85}
      style={{
        width:            mesaCardSize,
        height:           mesaCardSize,
        backgroundColor:  config.bg,
        borderColor:      selected ? '#F39C12'
                        : demorado ? ROJO_ALERTA
                        : config.border,
        // La demora engruesa el borde: se ve de lejos sin cambiar
        // el color que identifica el estado.
        borderWidth:      selected ? 3 : demorado ? 3 : 2,
        borderRadius:     16,
        alignItems:       'center',
        justifyContent:   'center',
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
        size={isTablet ? 26 : 20}
        color={demorado ? ROJO_ALERTA : config.text}
        style={{ marginVertical: 3 }}
      />

      {/* Mesero si está ocupada */}
      {servicio !== 'Libre' && mesa.mesero && (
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

      {/* Reloj: solo mientras falte entregar.
          Ya entregado, el tiempo deja de ser una alerta. */}
      {servicio === 'Tomado' && mesa.minutosSinEntregar != null && (
        <Text
          style={{
            color:      demorado ? ROJO_ALERTA : '#9CA3AF',
            fontSize:   fontSize.xs,
            fontWeight: demorado ? '700' : '600',
          }}
        >
          {mesa.minutosSinEntregar}m
        </Text>
      )}

      {/* Label de estado */}
      <Text
        style={{
          color:      demorado ? ROJO_ALERTA : config.text,
          fontSize:   fontSize.xs,
          fontWeight: '500',
        }}
        numberOfLines={1}
      >
        {demorado ? 'Demorado' : config.label}
      </Text>

      {/* Contador de rondas pendientes cuando hay más de una */}
      {servicio === 'Tomado' && (mesa.rondasPendientes ?? 0) > 1 && (
        <View
          style={{
            position: 'absolute',
            top: 6, right: 6,
            backgroundColor: '#E67E22',
            minWidth: 18, height: 18,
            borderRadius: 9,
            alignItems: 'center', justifyContent: 'center',
            paddingHorizontal: 4,
          }}
        >
          <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>
            {mesa.rondasPendientes}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}