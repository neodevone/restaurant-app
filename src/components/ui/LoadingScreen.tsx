// src/components/ui/LoadingScreen.tsx

import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useResponsive } from '../../hooks/useResponsive';

interface LoadingScreenProps {
  mensaje?: string;
  full?:    boolean; // Ocupa toda la pantalla
}

export function LoadingScreen({
  mensaje = 'Cargando...',
  full    = true,
}: LoadingScreenProps) {
  const { isTablet, fontSize } = useResponsive();

  return (
    <View className={`
      items-center justify-center bg-white
      ${full ? 'flex-1' : 'py-12'}
    `}>
      <ActivityIndicator
        size={isTablet ? 'large' : 'large'}
        color="#1B4F72"
      />
      <Text
        className="text-gray-500 mt-4 font-medium"
        style={{ fontSize: fontSize.base }}
      >
        {mensaje}
      </Text>
    </View>
  );
}

// Overlay de carga — para cuando se procesa una acción
export function LoadingOverlay({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <View className="
      absolute inset-0 bg-black/40
      items-center justify-center z-50
    ">
      <View className="bg-white rounded-2xl p-8 items-center shadow-2xl">
        <ActivityIndicator size="large" color="#1B4F72" />
        <Text className="text-dark font-semibold mt-4 text-base">
          Procesando...
        </Text>
      </View>
    </View>
  );
}

// Estado vacío — cuando no hay datos que mostrar
export function EmptyState({
  icono,
  titulo,
  descripcion,
  accion,
}: {
  icono?:       string;
  titulo:       string;
  descripcion?: string;
  accion?:      React.ReactNode;
}) {
  const { fontSize } = useResponsive();

  return (
    <View className="flex-1 items-center justify-center py-16 px-8">
      {icono && (
        <Text style={{ fontSize: 64 }} className="mb-4">
          {icono}
        </Text>
      )}
      <Text
        className="text-dark font-bold text-center mb-2"
        style={{ fontSize: fontSize.xl }}
      >
        {titulo}
      </Text>
      {descripcion && (
        <Text
          className="text-gray-400 text-center mb-6"
          style={{ fontSize: fontSize.base }}
        >
          {descripcion}
        </Text>
      )}
      {accion}
    </View>
  );
}
