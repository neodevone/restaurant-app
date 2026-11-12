// src/components/mesas/MapaMesas.tsx

import React from 'react';
import { View, Text, FlatList, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Application from 'expo-application';
import { Mesa, Zona } from '../../types';
import { MesaCard } from './MesaCard';
import { useResponsive } from '../../hooks/useResponsive';
import { EmptyState } from '../ui/LoadingScreen';

interface MapaMesasProps {
  mesas:         Mesa[];
  zonas:         Zona[];
  isLoading:     boolean;
  onRefresh:     () => void;
  onMesaPress:   (mesa: Mesa) => void;
  mesaSelected?: string | null;
}

// Colores para los contadores por estado en el header de zona
const ESTADO_BADGE: Record<string, { bg: string; text: string; label: string }> = {
  'Libre':     { bg: 'bg-green-100',  text: 'text-success', label: 'libre'   },
  'Ocupada':   { bg: 'bg-blue-100',   text: 'text-primary', label: 'ocupada' },
  'Sucia':     { bg: 'bg-gray-100',   text: 'text-gray-500',label: 'sucia'   },
  'Reservada': { bg: 'bg-yellow-100', text: 'text-yellow-600', label: 'reservada' },
};

export function MapaMesas({
  mesas,
  zonas,
  isLoading,
  onRefresh,
  onMesaPress,
  mesaSelected,
}: MapaMesasProps) {
  const { fontSize } = useResponsive();
  const insets = useSafeAreaInsets();

  // Piso mínimo: si el ROM reporta 0 pero la barra de navegación
  // sigue visible, igual queda aire suficiente bajo la última fila.
  const espacioInferior = Math.max(insets.bottom, 16) + 16;

  // Agrupar mesas activas por zona
  const mesasPorZona = zonas
    .filter(z => z.activa)
    .map(zona => ({
      zona,
      mesas: mesas.filter(m => m.zonaID === zona.zonaID),
    }))
    .filter(g => g.mesas.length > 0);

  if (!isLoading && mesas.length === 0) {
    return (
      <EmptyState
        icono="🪑"
        titulo="No hay mesas configuradas"
        descripcion="El administrador debe configurar las zonas y mesas del restaurante"
      />
    );
  }

  return (
    <FlatList
      data={mesasPorZona}
      keyExtractor={item => item.zona.zonaID}
      refreshControl={
        <RefreshControl
          refreshing={isLoading}
          onRefresh={onRefresh}
          colors={['#1B4F72']}
          tintColor="#1B4F72"
        />
      }
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: espacioInferior,
      }}
      ListFooterComponent={
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <Text style={{ fontSize: fontSize.xs, color: '#9CA3AF' }}>
            by Alyneo · v{Application.nativeApplicationVersion} ({Application.nativeBuildVersion})
          </Text>
        </View>
      }
      renderItem={({ item: { zona, mesas: mesasZona } }) => (
        <View className="mb-6">

          {/* ── Header de zona ─────────────────── */}
          <View className="flex-row items-center gap-2 mb-3 flex-wrap">
            <View className="w-1 h-6 bg-primary rounded-full" />
            <Text
              className="text-dark font-bold"
              style={{ fontSize: fontSize.lg }}
            >
              {zona.nombre}
            </Text>
            <View className="bg-primary/10 px-2 py-0.5 rounded-lg ml-1">
              <Text
                className="text-primary font-semibold"
                style={{ fontSize: fontSize.xs }}
              >
                {mesasZona.length} mesas
              </Text>
            </View>

            {/* Contadores por estado en esta zona */}
            <View className="flex-row gap-2 ml-auto">
              {Object.entries(ESTADO_BADGE).map(([estado, conf]) => {
                const count = mesasZona.filter(m => m.estado === estado).length;
                if (count === 0) return null;
                return (
                  <View
                    key={estado}
                    className={`px-2 py-0.5 rounded-lg ${conf.bg}`}
                  >
                    <Text
                      className={`font-semibold ${conf.text}`}
                      style={{ fontSize: fontSize.xs }}
                    >
                      {count} {conf.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* ── Grid de mesas ──────────────────── */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 0 }}>
            {mesasZona.map(mesa => (
              <MesaCard
                key={mesa.mesaID}
                mesa={mesa}
                onPress={onMesaPress}
                selected={mesaSelected === mesa.mesaID}
              />
            ))}
          </View>
        </View>
      )}
    />
  );
}