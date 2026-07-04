// app/(cocina)/index.tsx

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, FlatList,
  TouchableOpacity, RefreshControl,
  AppState, AppStateStatus,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { comandasApi } from '../../src/api/comandas.api';
import { useResponsive } from '../../src/hooks/useResponsive';
import { useSocketCocina } from '../../src/hooks/useSocket';
import { ComandaCard } from '../../src/components/kds/ComandaCard';
import { LoadingScreen, EmptyState } from '../../src/components/ui/LoadingScreen';
import { CONFIG } from '../../src/constants/config';
import { Comanda, ItemComanda } from '../../src/types';

// Calcula el semáforo y segundos desde la hora de envío (ISO string)
// sin necesidad de llamar al backend.
function calcularTiempoLocal(horaEnviada: string): {
  segundosDesdeEnvio: number;
  minutosDesdeEnvio:  number;
  semaforo:           'VERDE' | 'AMARILLO' | 'ROJO';
} {
  const segundos = Math.floor(
    (Date.now() - new Date(horaEnviada).getTime()) / 1000
  );
  const minutos = Math.floor(segundos / 60);
  const semaforo =
    minutos >= CONFIG.KDS.AMARILLO ? 'ROJO'
    : minutos >= CONFIG.KDS.VERDE  ? 'AMARILLO'
    : 'VERDE';

  return { segundosDesdeEnvio: segundos, minutosDesdeEnvio: minutos, semaforo };
}

export default function KDSScreen() {
  const { isTablet, columnasKDS, fontSize } = useResponsive();

  const [comandas,     setComandas]     = useState<Comanda[]>([]);
  const [itemsMap,     setItemsMap]     = useState<Record<string, ItemComanda[]>>({});
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);
  const [filtroEstado, setFiltroEstado] = useState<string | null>(null);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  // ── WebSocket — tiempo real ───────────────────────

  useSocketCocina({
    onComandaNueva: useCallback((comanda: Comanda) => {
      setComandas(prev => {
        if (prev.find(c => c.comandaID === comanda.comandaID)) return prev;

        const tiempos = calcularTiempoLocal(comanda.horaEnviada);
        return [{
          ...comanda,
          semaforo:           tiempos.semaforo,
          segundosDesdeEnvio: tiempos.segundosDesdeEnvio,
          minutosDesdeEnvio:  tiempos.minutosDesdeEnvio,
          estado:             comanda.estado      ?? 'Pendiente',
          prioridad:          comanda.prioridad   ?? 0,
          numeroRonda:        comanda.numeroRonda ?? 1,
          mesaAlias:          comanda.mesaAlias   ?? 'Para llevar',
          zonaNombre:         comanda.zonaNombre  ?? '',
          numeroPedido:       comanda.numeroPedido ?? 0,
        }, ...prev];
      });
      cargarItemsComanda(comanda.comandaID);
    }, []),

    onComandaCancelada: useCallback((data: { comandaID: string }) => {
      setComandas(prev => prev.filter(c => c.comandaID !== data.comandaID));
    }, []),
  });

  // ── Cargar datos (solo en mount y refresh manual) ─

  const cargarKDS = useCallback(async (silencioso = false) => {
    if (!silencioso) setLoading(true);
    try {
      const data = await comandasApi.kds();
      // Calcular tiempos localmente — no depender del servidor para esto
      const conTiempos = data.map(c => ({
        ...c,
        ...calcularTiempoLocal(c.horaEnviada),
      }));
      setComandas(conTiempos);
      await Promise.all(data.map(c => cargarItemsComanda(c.comandaID)));
    } catch { /* silencioso */ }
    finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  async function cargarItemsComanda(comandaID: string) {
    try {
      const items = await comandasApi.items(comandaID);
      setItemsMap(prev => ({ ...prev, [comandaID]: items }));
    } catch { /* silencioso */ }
  }

  // ── Reloj local — actualiza semáforo cada 30s ─────
  // Sin llamar a la API. Solo recalcula tiempos en memoria.
  useEffect(() => {
    const tick = setInterval(() => {
      setComandas(prev => prev.map(c => ({
        ...c,
        ...calcularTiempoLocal(c.horaEnviada),
      })));
    }, 30_000); // cada 30 segundos — suficiente para el semáforo

    return () => clearInterval(tick);
  }, []);

  // ── Mount y vuelta a foreground ───────────────────

  useEffect(() => {
    cargarKDS();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextState === 'active'
      ) {
        cargarKDS(true);
      }
      appState.current = nextState;
    });
    return () => sub.remove();
  }, []);

  function handleRefresh() {
    setRefreshing(true);
    cargarKDS();
  }

  // ── Filtros ───────────────────────────────────────

  const FILTROS = [
    { label: 'Todas',         value: null              },
    { label: 'Pendientes',    value: 'Pendiente'       },
    { label: 'En preparación',value: 'En Preparacion'  },
    { label: 'Listas',        value: 'Lista'           },
  ];

  const comandasFiltradas = filtroEstado
    ? comandas.filter(c => c.estado === filtroEstado)
    : comandas;

  const comandasOrdenadas = [...comandasFiltradas].sort((a, b) => {
    if (b.prioridad !== a.prioridad) return b.prioridad - a.prioridad;
    return b.segundosDesdeEnvio - a.segundosDesdeEnvio;
  });

  const rojas    = comandas.filter(c => c.semaforo === 'ROJO').length;
  const amarillas= comandas.filter(c => c.semaforo === 'AMARILLO').length;
  const verdes   = comandas.filter(c => c.semaforo === 'VERDE').length;

  // ── Render ────────────────────────────────────────

  if (loading) {
    return (
      <View className="flex-1 bg-dark items-center justify-center">
        <LoadingScreen mensaje="Cargando comandas..." />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-dark">

      {/* ── Barra de estado ──────────────────── */}
      <View className="bg-gray-900 px-6 py-3
                       flex-row items-center gap-4
                       border-b border-gray-700">

        <View className="flex-row gap-4">
          {[
            { count: rojas,     color: 'bg-danger',  label: 'Rojas'    },
            { count: amarillas, color: 'bg-warning',  label: 'Amarillas'},
            { count: verdes,    color: 'bg-success',  label: 'En tiempo'},
          ].map(({ count, color, label }) => (
            <View key={label} className="items-center">
              <View className={`${color} w-9 h-9 rounded-xl items-center justify-center`}>
                <Text className="text-white font-bold" style={{ fontSize: fontSize.base }}>
                  {count}
                </Text>
              </View>
              <Text className="text-gray-500 mt-0.5" style={{ fontSize: fontSize.xs }}>
                {label}
              </Text>
            </View>
          ))}
        </View>

        <View className="flex-1 items-center">
          <Text className="text-white font-bold" style={{ fontSize: fontSize.xxl }}>
            {comandas.length}
          </Text>
          <Text className="text-gray-400" style={{ fontSize: fontSize.xs }}>
            comandas activas
          </Text>
        </View>

        <TouchableOpacity onPress={handleRefresh} className="bg-gray-700 p-3 rounded-xl">
          <Ionicons name="refresh" size={20} color="white" />
        </TouchableOpacity>
      </View>

      {/* ── Filtros ──────────────────────────── */}
      <View className="flex-row px-4 py-2 gap-2 bg-gray-900">
        {FILTROS.map(({ label, value }) => (
          <TouchableOpacity
            key={label}
            onPress={() => setFiltroEstado(value)}
            className={`px-4 py-2 rounded-xl ${
              filtroEstado === value ? 'bg-primary' : 'bg-gray-700'
            }`}
          >
            <Text
              className={`font-semibold ${
                filtroEstado === value ? 'text-white' : 'text-gray-300'
              }`}
              style={{ fontSize: fontSize.sm }}
            >
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Grid de comandas ─────────────────── */}
      {comandasOrdenadas.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <EmptyState
            icono="✅"
            titulo="Sin comandas pendientes"
            descripcion="La cocina está al día — no hay órdenes activas"
          />
        </View>
      ) : (
        <FlatList
          data={comandasOrdenadas}
          keyExtractor={item => item.comandaID}
          numColumns={columnasKDS}
          key={`kds-cols-${columnasKDS}`}
          contentContainerStyle={{ padding: 8 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="white"
            />
          }
          renderItem={({ item }) => (
            <ComandaCard
              comanda={item}
              items={itemsMap[item.comandaID] ?? []}
              onActualizar={cargarKDS}
            />
          )}
        />
      )}
    </View>
  );
}