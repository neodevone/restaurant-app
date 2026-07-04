// src/components/dashboard/GraficaHoras.tsx

import React from 'react';
import { View, Text } from 'react-native';
import { VentaPorHora } from '../../types';
import { useResponsive } from '../../hooks/useResponsive';

interface GraficaHorasProps {
  datos: VentaPorHora[];
}

export function GraficaHoras({ datos }: GraficaHorasProps) {
  const { isTablet, fontSize } = useResponsive();

  if (datos.length === 0) {
    return (
      <View className="h-32 items-center justify-center">
        <Text className="text-gray-400"
          style={{ fontSize: fontSize.sm }}
        >
          Sin datos de ventas por hora
        </Text>
      </View>
    );
  }

  const maxVentas = Math.max(...datos.map(d => d.totalVentas), 1);

  // Rellenar horas sin datos con 0
  const horas = Array.from({ length: 24 }, (_, i) => {
    const dato = datos.find(d => d.hora === i);
    return {
      hora:        i,
      totalVentas: dato?.totalVentas  ?? 0,
      totalPedidos: dato?.totalPedidos ?? 0,
    };
  }).filter(h => {
    // Mostrar solo el rango horario relevante (6am a 23pm)
    return h.hora >= 6 && h.hora <= 23;
  });

  const barWidth = isTablet ? 28 : 18;
  const maxAltura = isTablet ? 100 : 70;

  return (
    <View>
      {/* Barras */}
      <View className="flex-row items-end gap-1 pb-2"
        style={{ height: maxAltura + 30 }}
      >
        {horas.map(({ hora, totalVentas, totalPedidos }) => {
          const altura = totalVentas > 0
            ? Math.max(4, (totalVentas / maxVentas) * maxAltura)
            : 2;

          const esHoraPico = totalVentas === maxVentas && totalVentas > 0;

          return (
            <View
              key={hora}
              className="items-center flex-1"
            >
              {/* Valor encima de la barra pico */}
              {esHoraPico && (
                <Text
                  className="text-primary font-bold mb-1"
                  style={{ fontSize: 9 }}
                >
                  ${(totalVentas / 1000).toFixed(0)}k
                </Text>
              )}

              {/* Barra */}
              <View
                style={{
                  height:          altura,
                  width:           barWidth,
                  backgroundColor: esHoraPico ? '#1B4F72' : '#2E86C1',
                  borderRadius:    4,
                  opacity:         totalVentas > 0 ? 1 : 0.2,
                }}
              />

              {/* Hora */}
              {hora % 3 === 0 && (
                <Text
                  className="text-gray-400 mt-1"
                  style={{ fontSize: 9 }}
                >
                  {hora}h
                </Text>
              )}
            </View>
          );
        })}
      </View>

      {/* Leyenda */}
      <View className="flex-row justify-between mt-1">
        <Text className="text-gray-400"
          style={{ fontSize: fontSize.xs }}
        >
          6:00 am
        </Text>
        <Text className="text-gray-400"
          style={{ fontSize: fontSize.xs }}
        >
          Ventas por hora del día
        </Text>
        <Text className="text-gray-400"
          style={{ fontSize: fontSize.xs }}
        >
          11:00 pm
        </Text>
      </View>
    </View>
  );
}