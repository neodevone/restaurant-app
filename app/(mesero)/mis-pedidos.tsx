// app/(mesero)/mis-pedidos.tsx

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList,
  TouchableOpacity, RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { pedidosApi } from '../../src/api/pedidos.api';
import { useAuthStore } from '../../src/store/auth.store';
import { useResponsive } from '../../src/hooks/useResponsive';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { LoadingScreen, EmptyState } from '../../src/components/ui/LoadingScreen';
import { Pedido } from '../../src/types';

// Rojo de marca — mismo tono que header, botón "Mis pedidos",
// mesa Ocupada, etc. Antes esta pantalla usaba bg-primary/
// text-primary (azul), que no coincidía con el resto de la app.
const ROJO = '#C0392B';

const ESTADO_CONFIG: Record<string, {
  variant: 'success' | 'warning' | 'primary' | 'danger' | 'neutral';
  icono:   string;
}> = {
  Abierto:     { variant: 'primary', icono: '🟢' },
  'Por Pagar': { variant: 'warning', icono: '🟡' },
  Pagado:      { variant: 'success', icono: '✅' },
  Cancelado:   { variant: 'danger',  icono: '❌' },
};

export default function MisPedidosScreen() {
  const router   = useRouter();
  const { fontSize } = useResponsive();
  const { usuario }  = useAuthStore();
  const insets = useSafeAreaInsets();

  const [pedidos,    setPedidos]    = useState<Pedido[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filtro,     setFiltro]     = useState<string | null>('Abierto');

  // Piso mínimo: si el ROM reporta 0 pero la barra de navegación
  // sigue visible, igual queda aire suficiente bajo el último pedido.
  const espacioInferior = Math.max(insets.bottom, 16) + 16;

  // ── Cargar pedidos ────────────────────────────────

  const cargarPedidos = useCallback(async () => {
    try {
      const data = await pedidosApi.listar(
        filtro ? { estado: filtro } : {}
      );
      // Filtrar solo los del mesero actual
      const misPedidos = data.filter(
        p => p.meseroID === usuario?.usuarioID
      );
      setPedidos(misPedidos);
    } catch {
      /* silencioso */
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filtro, usuario]);

  useEffect(() => {
    setLoading(true);
    cargarPedidos();
  }, [cargarPedidos]);

  function handleRefresh() {
    setRefreshing(true);
    cargarPedidos();
  }

  // ── Render ítem ───────────────────────────────────

  function renderPedido({ item }: { item: Pedido }) {
    const conf = ESTADO_CONFIG[item.estadoPedido]
      ?? ESTADO_CONFIG['Abierto'];

    const minutosAbierto = Math.floor(
      (Date.now() - new Date(item.fechaApertura).getTime()) / 60000
    );

    return (
      <TouchableOpacity
        onPress={() => router.push(
          `/(mesero)/pedido/${item.pedidoID}` as any
        )}
        activeOpacity={0.85}
      >
        <Card variant="default" className="mb-3">
          <View className="flex-row items-start gap-3">

            {/* Número pedido */}
            <View
              className="w-12 h-12 rounded-xl items-center justify-center"
              style={{ backgroundColor: ROJO }}
            >
              <Text className="text-white font-bold"
                style={{ fontSize: fontSize.sm }}
              >
                #{item.numeroPedido}
              </Text>
            </View>

            {/* Info principal */}
            <View className="flex-1">
              <View className="flex-row items-center gap-2 flex-wrap">
                <Text className="text-dark font-bold"
                  style={{ fontSize: fontSize.base }}
                >
                  {item.mesaAlias ?? 'Para llevar'}
                </Text>
                <Badge
                  label={item.estadoPedido}
                  variant={conf.variant}
                  size="sm"
                  dot
                />
              </View>

              <Text className="text-gray-400 mt-0.5"
                style={{ fontSize: fontSize.xs }}
              >
                {format(
                  new Date(item.fechaApertura),
                  'HH:mm',
                  { locale: es }
                )}
                {item.estadoPedido === 'Abierto' && (
                  ` • ${minutosAbierto}m abierto`
                )}
              </Text>

              {item.nombreCliente && (
                <Text className="text-secondary mt-0.5"
                  style={{ fontSize: fontSize.xs }}
                >
                  👤 {item.nombreCliente}
                </Text>
              )}
            </View>

            {/* Total + flecha */}
            <View className="items-end gap-1">
              <Text className="font-bold"
                style={{ fontSize: fontSize.base, color: ROJO }}
              >
                ${item.totalCuenta.toLocaleString()}
              </Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color="#9CA3AF"
              />
            </View>
          </View>
        </Card>
      </TouchableOpacity>
    );
  }

  // ── Render ────────────────────────────────────────

  if (loading) return <LoadingScreen mensaje="Cargando pedidos..." />;

  return (
    <View className="flex-1 bg-neutral">

      {/* ── Header ───────────────────────────── */}
      <View className="bg-white border-b border-gray-100 px-4 py-3">
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={() => router.back()}
            className="bg-neutral p-2 rounded-xl"
          >
            <Ionicons name="arrow-back" size={22} color="#1C2833" />
          </TouchableOpacity>
          <Text className="text-dark font-bold flex-1"
            style={{ fontSize: fontSize.lg }}
          >
            Mis pedidos
          </Text>
        </View>

        {/* Filtros de estado — solo Activos y Todos.
            "Por cobrar" no aporta nada distinto de Activos con el
            flujo actual (mesero envía → cajero cobra directo). */}
        <View className="flex-row gap-2 mt-3">
          {[
            { label: 'Activos', value: 'Abierto' },
            { label: 'Todos',    value: null      },
          ].map(({ label, value }) => {
            const seleccionado = filtro === value;
            return (
              <TouchableOpacity
                key={label}
                onPress={() => setFiltro(value)}
                className="px-4 py-2 rounded-xl border"
                style={{
                  backgroundColor: seleccionado ? ROJO : '#fff',
                  borderColor: seleccionado ? ROJO : '#e5e7eb',
                }}
              >
                <Text
                  className="font-semibold"
                  style={{
                    fontSize: fontSize.sm,
                    color: seleccionado ? '#fff' : '#1C2833',
                  }}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* ── Lista ────────────────────────────── */}
      <FlatList
        data={pedidos}
        keyExtractor={item => item.pedidoID}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: espacioInferior,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#1B4F72']}
          />
        }
        renderItem={renderPedido}
        ListEmptyComponent={
          <EmptyState
            icono="📋"
            titulo="Sin pedidos"
            descripcion={
              filtro === 'Abierto'
                ? 'No tienes pedidos activos en este momento'
                : 'No hay pedidos con este filtro'
            }
          />
        }
      />
    </View>
  );
}