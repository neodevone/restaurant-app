// app/(mesero)/pedido/[id].tsx

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, Alert, RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { pedidosApi } from '../../../src/api/pedidos.api';
import { comandasApi } from '../../../src/api/comandas.api';
import { getErrorMessage } from '../../../src/api/client';
import { useResponsive } from '../../../src/hooks/useResponsive';
import { useMesasStore } from '../../../src/store/mesas.store';
import { usePedidoStore } from '../../../src/store/pedido.store';
import { Card } from '../../../src/components/ui/Card';
import { Badge } from '../../../src/components/ui/Badge';
import { Button } from '../../../src/components/ui/Button';
import { SemaforoBadge } from '../../../src/components/ui/Badge';
import { LoadingScreen, LoadingOverlay } from '../../../src/components/ui/LoadingScreen';
import { Pedido, DetallePedido, Comanda } from '../../../src/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

// ── Helpers ───────────────────────────────────────────

const ESTADO_ITEM_CONFIG: Record<string, {
  label:   string;
  variant: 'success' | 'warning' | 'primary' | 'danger' | 'neutral';
  icono:   string;
}> = {
  Pendiente:        { label: 'Pendiente',  variant: 'neutral', icono: '⏳' },
  'En Preparacion': { label: 'Preparando', variant: 'warning', icono: '👨‍🍳' },
  Listo:            { label: 'Listo',      variant: 'success', icono: '✅' },
  Entregado:        { label: 'Entregado',  variant: 'primary', icono: '🍽️' },
  Cancelado:        { label: 'Cancelado',  variant: 'danger',  icono: '❌' },
};

const ESTADO_PEDIDO_CONFIG: Record<string, {
  label:   string;
  variant: 'success' | 'warning' | 'primary' | 'danger' | 'neutral';
}> = {
  Abierto:     { label: 'Abierto',   variant: 'primary' },
  'Por Pagar': { label: 'Por Pagar', variant: 'warning' },
  Pagado:      { label: 'Pagado',    variant: 'success' },
  Cancelado:   { label: 'Cancelado', variant: 'danger'  },
};

export default function VerPedidoScreen() {
  const { id }   = useLocalSearchParams<{ id: string }>();
  const router   = useRouter();
  const { isTablet, isLandscape, fontSize } = useResponsive();

  const { cargarMesas, cambiarEstadoLocal } = useMesasStore();
  const { seleccionarMesa, limpiarCarrito } = usePedidoStore();

  const [pedido,        setPedido]        = useState<Pedido | null>(null);
  const [detalle,       setDetalle]       = useState<DetallePedido[]>([]);
  const [comandas,      setComandas]      = useState<Comanda[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]    = useState(false);
  const [loadingAccion, setLoadingAccion] = useState(false);

  // ELIMINADO: handleSolicitarCuenta
  // El mesero ya no solicita cuenta. El cajero busca la mesa directamente
  // y ejecuta iniciarCobro, que pone la mesa en Sucia.

  // ── Cargar datos ──────────────────────────────────

  const cargarDatos = useCallback(async () => {
    if (!id) return;
    try {
      const [p, d, c] = await Promise.all([
        pedidosApi.obtener(id),
        pedidosApi.detalle(id),
        comandasApi.historialPedido(id),
      ]);
      setPedido(p);
      setDetalle(d);
      setComandas(c);
    } catch {
      Alert.alert('Error', 'No se pudo cargar el pedido');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  function handleRefresh() {
    setRefreshing(true);
    cargarDatos();
  }

  // ── Agregar ronda ─────────────────────────────────

  async function handleAgregarRonda() {
    if (!pedido) return;
    limpiarCarrito();
    seleccionarMesa({
      mesaID:     pedido.mesaID ?? '',
      zonaID:     '',
      zonaNombre: '',
      alias:      pedido.mesaAlias ?? 'Mesa',
      capacidad:  1,
      estado:     'Ocupada',
      posicionX:  0,
      posicionY:  0,
      activa:     true,
      pedidoID:   pedido.pedidoID,
    });
    router.push('/(mesero)/pedido/nuevo' as any);
  }

  // ── Cancelar pedido ───────────────────────────────
  // El backend pone la mesa en Sucia automáticamente.
  // El mesero no toca el estado de la mesa.

  async function handleCancelar() {
    if (!pedido) return;
    Alert.alert(
      '⚠️ Cancelar pedido',
      '¿Estás seguro? Esta acción no se puede deshacer.',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, cancelar',
          style: 'destructive',
          onPress: async () => {
            setLoadingAccion(true);
            try {
              await pedidosApi.cancelar(pedido.pedidoID);
              // Backend pone la mesa en Sucia automáticamente.
              // Actualización optimista local para que el mapa
              // refleje el cambio sin esperar el WebSocket.
              if (pedido.mesaID) {
                cambiarEstadoLocal(pedido.mesaID, 'Sucia');
              }
              cargarMesas();
              router.replace('/(mesero)');
            } catch (err) {
              Alert.alert('Error', getErrorMessage(err));
            } finally {
              setLoadingAccion(false);
            }
          },
        },
      ]
    );
  }

  // ── Loading ───────────────────────────────────────

  if (loading) return <LoadingScreen mensaje="Cargando pedido..." />;
  if (!pedido) return <LoadingScreen mensaje="Pedido no encontrado" />;

  const estadoPedidoConf = ESTADO_PEDIDO_CONFIG[pedido.estadoPedido];

  // El mesero solo puede agregar ítems o cancelar mientras el pedido está Abierto.
  // "Solicitar cuenta" se eliminó — el cajero busca la mesa directamente.
  const puedeAgregarRonda = pedido.estadoPedido === 'Abierto';
  const puedeCancelar     = pedido.estadoPedido === 'Abierto';

  const showSideBySide = isTablet && isLandscape;

  return (
    <View className="flex-1 bg-neutral">
      <LoadingOverlay visible={loadingAccion} />

      {/* ── Header ───────────────────────────── */}
      <View className="bg-white border-b border-gray-100 px-4 py-3">
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={() => router.back()}
            className="bg-neutral p-2 rounded-xl"
          >
            <Ionicons name="arrow-back" size={22} color="#1C2833" />
          </TouchableOpacity>

          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="text-dark font-bold" style={{ fontSize: fontSize.lg }}>
                Pedido #{pedido.numeroPedido}
              </Text>
              <Badge
                label={estadoPedidoConf.label}
                variant={estadoPedidoConf.variant}
                size="sm"
              />
            </View>
            <Text className="text-gray-400" style={{ fontSize: fontSize.xs }}>
              {pedido.mesaAlias ?? 'Para llevar'} •{' '}
              {pedido.mesero} •{' '}
              {format(new Date(pedido.fechaApertura), 'HH:mm', { locale: es })}
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleRefresh}
            className="bg-neutral p-2 rounded-xl"
          >
            <Ionicons name="refresh" size={20} color="#1B4F72" />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Contenido ────────────────────────── */}
      <View className={`flex-1 ${showSideBySide ? 'flex-row' : 'flex-col'}`}>

        {/* ── Panel izquierdo — ítems por ronda ── */}
        <ScrollView
          className={showSideBySide ? 'flex-1' : 'flex-1'}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#1B4F72']}
            />
          }
        >
          {comandas.map((comanda) => (
            <Card key={comanda.comandaID} className="mb-4">

              {/* Header ronda */}
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center gap-2">
                  <View className="w-7 h-7 bg-primary rounded-full
                                   items-center justify-center">
                    <Text
                      className="text-white font-bold"
                      style={{ fontSize: fontSize.xs }}
                    >
                      {comanda.numeroRonda}
                    </Text>
                  </View>
                  <Text className="text-dark font-bold" style={{ fontSize: fontSize.base }}>
                    Ronda {comanda.numeroRonda}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2">
                  <SemaforoBadge
                    semaforo={comanda.semaforo}
                    minutos={comanda.minutosDesdeEnvio}
                  />
                  <Badge
                    label={comanda.estado}
                    variant={
                      comanda.estado === 'Despachada'     ? 'success' :
                      comanda.estado === 'Lista'          ? 'success' :
                      comanda.estado === 'En Preparacion' ? 'warning' :
                      comanda.estado === 'Pendiente'      ? 'neutral' :
                      'danger'
                    }
                    size="sm"
                  />
                </View>
              </View>

              {/* Items de la ronda */}
              {detalle
                .filter(item =>
                  new Date(item.horaPedido) >= new Date(comanda.horaEnviada)
                )
                .map(item => {
                  const conf = ESTADO_ITEM_CONFIG[item.estadoItem]
                    ?? ESTADO_ITEM_CONFIG['Pendiente'];
                  return (
                    <View
                      key={item.detalleID}
                      className="flex-row items-center py-2
                                 border-b border-gray-50 gap-3"
                    >
                      <Text style={{ fontSize: isTablet ? 20 : 16 }}>
                        {conf.icono}
                      </Text>
                      <View className="flex-1">
                        <View className="flex-row items-center gap-2">
                          <View className="bg-primary/10 px-2 py-0.5 rounded-lg">
                            <Text
                              className="text-primary font-bold"
                              style={{ fontSize: fontSize.xs }}
                            >
                              x{item.cantidad}
                            </Text>
                          </View>
                          <Text
                            className="text-dark font-semibold flex-1"
                            style={{ fontSize: fontSize.sm }}
                            numberOfLines={1}
                          >
                            {item.articulo}
                          </Text>
                        </View>
                        {item.notasEspeciales && (
                          <Text
                            className="text-secondary mt-0.5"
                            style={{ fontSize: fontSize.xs }}
                          >
                            📝 {item.notasEspeciales}
                          </Text>
                        )}
                      </View>
                      <Text className="text-gray-500" style={{ fontSize: fontSize.xs }}>
                        ${item.subtotal.toLocaleString()}
                      </Text>
                      <Badge label={conf.label} variant={conf.variant} size="sm" />
                    </View>
                  );
                })
              }
            </Card>
          ))}
        </ScrollView>

        {/* ── Panel derecho — resumen + acciones ─ */}
        <View className={`
          bg-white border-t border-gray-100
          ${showSideBySide ? 'w-72 border-l border-t-0' : ''}
        `}>
          <ScrollView contentContainerStyle={{ padding: 16 }}>

            {/* Totales */}
            <Card variant="flat" className="mb-4">
              <Text className="text-dark font-bold mb-3" style={{ fontSize: fontSize.base }}>
                Resumen
              </Text>
              <View className="gap-2">
                {[
                  { label: 'Subtotal',  value: pedido.subtotal         },
                  { label: 'IVA 19%',   value: pedido.totalImpuestos   },
                  { label: 'Descuento', value: -pedido.totalDescuento  },
                ].map(({ label, value }) => (
                  <View key={label} className="flex-row justify-between">
                    <Text className="text-gray-400" style={{ fontSize: fontSize.sm }}>
                      {label}
                    </Text>
                    <Text className="text-dark" style={{ fontSize: fontSize.sm }}>
                      ${value.toLocaleString()}
                    </Text>
                  </View>
                ))}
                <View className="flex-row justify-between
                                 pt-2 border-t border-gray-200 mt-1">
                  <Text className="text-dark font-bold" style={{ fontSize: fontSize.lg }}>
                    Total
                  </Text>
                  <Text className="text-primary font-bold" style={{ fontSize: fontSize.lg }}>
                    ${pedido.totalCuenta.toLocaleString()}
                  </Text>
                </View>
              </View>
            </Card>

            {/* Info del pedido */}
            <Card variant="flat" className="mb-4">
              {[
                { icono: '👤', label: 'Mesero',   value: pedido.mesero              },
                { icono: '👥', label: 'Personas',  value: `${pedido.numeroPersonas}` },
                { icono: '🕐', label: 'Abierto',
                  value: format(new Date(pedido.fechaApertura), 'HH:mm dd/MM', { locale: es })
                },
              ].map(({ icono, label, value }) => (
                <View key={label} className="flex-row items-center gap-2 py-1.5">
                  <Text style={{ fontSize: 16 }}>{icono}</Text>
                  <Text className="text-gray-400" style={{ fontSize: fontSize.sm }}>
                    {label}:
                  </Text>
                  <Text className="text-dark font-semibold" style={{ fontSize: fontSize.sm }}>
                    {value}
                  </Text>
                </View>
              ))}
            </Card>

            {/* Acciones — solo Abierto */}
            <View className="gap-3">
              {puedeAgregarRonda && (
                <Button
                  label="➕  Agregar más items"
                  variant="secondary"
                  size="lg"
                  fullWidth
                  onPress={handleAgregarRonda}
                />
              )}

              {/* "Solicitar cuenta" eliminado.
                  El cajero busca la mesa directamente y cobra.
                  El mesero no necesita hacer nada para que la caja cobre. */}

              {puedeCancelar && (
                <Button
                  label="Cancelar pedido"
                  variant="danger"
                  size="md"
                  fullWidth
                  onPress={handleCancelar}
                />
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </View>
  );
}