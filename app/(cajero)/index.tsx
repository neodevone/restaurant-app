// app/(cajero)/index.tsx

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  RefreshControl, TextInput, Alert, Modal,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { pagosApi } from '../../src/api/pagos.api';
import { mesasApi } from '../../src/api/mesas.api';
import { useResponsive } from '../../src/hooks/useResponsive';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { LoadingScreen, EmptyState, LoadingOverlay } from '../../src/components/ui/LoadingScreen';
import { Pedido, Mesa } from '../../src/types';

import { useCajeroStore } from '../../src/store/cajero.store';
import { mostrarAviso } from '../../src/utils/mensajes';

export default function CajeroIndexScreen() {
  const router = useRouter();
  const { fontSize } = useResponsive();

  // para refresco automático al volver a la pantalla o por WebSocket
  const { refreshCount } = useCajeroStore();

  // ── Estado ────────────────────────────────────────

  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [buscar, setBuscar] = useState('');

  // Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [mesaSelec, setMesaSelec] = useState<Mesa | null>(null);
  const [pedidosMesa, setPedidosMesa] = useState<Pedido[]>([]);
  const [loadingMesa, setLoadingMesa] = useState(false);
  const [loadingIniciar, setLoadingIniciar] = useState<string | null>(null);

  // ── Cargar mesas activas ──────────────────────────
  // Mesas que tienen pedido Abierto o Por Pagar.
  // Por Pagar sube primero; dentro de cada grupo, más antiguo arriba.

  const cargarMesas = useCallback(async () => {
    try {
      const data = await mesasApi.listarConPedido();
      const activas = (data as Mesa[])
        .filter(m => m.pedidoID != null)
        .sort((a, b) => {
          const aPrio = a.estadoPedido === 'Por Pagar' ? 0 : 1;
          const bPrio = b.estadoPedido === 'Por Pagar' ? 0 : 1;
          if (aPrio !== bPrio) return aPrio - bPrio;
          return (
            new Date(a.fechaApertura ?? 0).getTime() -
            new Date(b.fechaApertura ?? 0).getTime()
          );
        });
      setMesas(activas);
    } catch { /* silencioso */ }
    finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarMesas();
    }, [cargarMesas])
  )

  // refreshCount es un número que incrementa en el store cada vez que
  // el layout recibe un evento WebSocket. Como es estado de Zustand,
  // React detecta el cambio aunque la pantalla ya esté montada.
  useEffect(() => {
    cargarMesas();
  }, [refreshCount]);

  function handleRefresh() {
    setRefreshing(true);
    cargarMesas();
  }

  // ── Filtrado local ────────────────────────────────

  const mesasFiltradas = buscar.trim().length === 0
    ? mesas
    : mesas.filter(m =>
      m.alias.toLowerCase().includes(buscar.toLowerCase()) ||
      (m.zonaNombre ?? '').toLowerCase().includes(buscar.toLowerCase())
    );

  // ── Abrir modal ───────────────────────────────────

  async function handleAbrirMesa(mesa: Mesa) {
    setMesaSelec(mesa);
    setLoadingMesa(true);
    setModalVisible(true);
    try {
      const pedidos = await pagosApi.pedidosPorMesa(mesa.mesaID);
      setPedidosMesa(pedidos);
    } catch (err: any) {
      mostrarAviso(err, { titulo: 'No se pudo cargar la mesa' });
      setModalVisible(false);
    } finally {
      setLoadingMesa(false);
    }
  }

  // ── Iniciar cobro ─────────────────────────────────
  // Aquí la mesa pasa a Sucia en el backend.

  async function handleIniciarCobro(pedido: Pedido) {
    setLoadingIniciar(pedido.pedidoID);
    try {
      await pagosApi.iniciarCobro(pedido.pedidoID);
      setModalVisible(false);
      setBuscar('');
      router.push(`/(cajero)/cobrar/${pedido.pedidoID}` as any);
    } catch (err: any) {
      mostrarAviso(err, { titulo: 'No se pudo iniciar el cobro' });
    } finally {
      setLoadingIniciar(null);
    }
  }

  // ── Render tarjeta de mesa ────────────────────────

  function renderMesa({ item }: { item: Mesa }) {
    const esPorPagar = item.estadoPedido === 'Por Pagar';
    const minutosAbert = item.fechaApertura
      ? Math.floor((Date.now() - new Date(item.fechaApertura).getTime()) / 60000)
      : (item.minutosOcupada ?? 0);

    return (
      <TouchableOpacity onPress={() => handleAbrirMesa(item)} activeOpacity={0.85}>
        <Card
          variant="default"
          className={`mb-3 border-l-4 ${esPorPagar ? 'border-l-warning' : 'border-l-primary'
            }`}
        >
          <View className="flex-row items-center gap-4">

            {/* Número pedido */}
            <View className={`
              w-14 h-14 rounded-xl items-center justify-center
              ${esPorPagar ? 'bg-warning' : 'bg-primary'}
            `}>
              <Text className="text-white font-bold" style={{ fontSize: fontSize.base }}>
                #{item.numeroPedido}
              </Text>
            </View>

            {/* Info */}
            <View className="flex-1">
              <View className="flex-row items-center gap-2 flex-wrap">
                <Text className="text-dark font-bold" style={{ fontSize: fontSize.lg }}>
                  {item.alias}
                </Text>
                <Badge
                  label={item.estadoPedido ?? 'Abierto'}
                  variant={esPorPagar ? 'warning' : 'primary'}
                  size="sm"
                  dot
                />
              </View>
              <View className="flex-row items-center gap-3 mt-1 flex-wrap">
                <View className="flex-row items-center gap-1">
                  <Ionicons name="person-outline" size={12} color="#9CA3AF" />
                  <Text className="text-gray-400" style={{ fontSize: fontSize.xs }}>
                    {item.mesero ?? '—'}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <Ionicons name="time-outline" size={12} color="#9CA3AF" />
                  <Text
                    className={minutosAbert > 90 ? 'text-danger' : 'text-gray-400'}
                    style={{ fontSize: fontSize.xs }}
                  >
                    {minutosAbert}m
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <Ionicons name="location-outline" size={12} color="#9CA3AF" />
                  <Text className="text-gray-400" style={{ fontSize: fontSize.xs }}>
                    {item.zonaNombre}
                  </Text>
                </View>
              </View>
            </View>

            {/* Total + acción */}
            <View className="items-end gap-1">
              <Text className="text-primary font-bold" style={{ fontSize: fontSize.xl }}>
                ${(item.totalCuenta ?? 0).toLocaleString()}
              </Text>
              <View className={`
                flex-row items-center gap-1 px-3 py-1 rounded-lg
                ${esPorPagar ? 'bg-warning' : 'bg-primary/10'}
              `}>
                <Ionicons
                  name="card-outline"
                  size={12}
                  color={esPorPagar ? 'white' : '#1B4F72'}
                />
                <Text
                  className={`font-semibold ${esPorPagar ? 'text-white' : 'text-primary'}`}
                  style={{ fontSize: fontSize.xs }}
                >
                  {esPorPagar ? 'Cobrar ahora' : 'Ver detalle'}
                </Text>
              </View>
            </View>
          </View>
        </Card>
      </TouchableOpacity>
    );
  }

  // ── Modal pedidos de la mesa ──────────────────────

  function renderModal() {
    return (
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-3xl p-6" style={{ maxHeight: '80%' }}>
            <LoadingOverlay visible={loadingMesa} />

            <View className="w-12 h-1 bg-gray-300 rounded-full self-center mb-4" />

            <View className="flex-row items-center gap-3 mb-4">
              <Text className="text-dark font-bold flex-1" style={{ fontSize: fontSize.xl }}>
                {mesaSelec?.alias ?? 'Mesa'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <View className="bg-blue-50 rounded-xl px-4 py-3 mb-4">
              <Text className="text-primary text-center" style={{ fontSize: fontSize.sm }}>
                💡 El primero de la lista es el cliente más antiguo — ese es el que está en caja
              </Text>
            </View>

            {pedidosMesa.length === 0 ? (
              <View className="items-center py-8">
                <Text className="text-gray-400" style={{ fontSize: fontSize.base }}>
                  No hay pedidos activos en esta mesa
                </Text>
              </View>
            ) : (
              pedidosMesa.map((pedido, index) => {
                const esPrimero = index === 0;
                const minutosAbert = Math.floor(
                  (Date.now() - new Date(pedido.fechaApertura).getTime()) / 60000
                );
                return (
                  <View
                    key={pedido.pedidoID}
                    className={`
                      rounded-2xl p-4 mb-3
                      ${esPrimero
                        ? 'bg-warning/10 border-2 border-warning'
                        : 'bg-gray-50 border border-gray-200'
                      }
                    `}
                  >
                    <View className="flex-row items-center gap-3">
                      <View className={`
                        w-12 h-12 rounded-xl items-center justify-center
                        ${esPrimero ? 'bg-warning' : 'bg-gray-300'}
                      `}>
                        <Text className="text-white font-bold" style={{ fontSize: fontSize.base }}>
                          #{pedido.numeroPedido}
                        </Text>
                      </View>

                      <View className="flex-1">
                        <View className="flex-row items-center gap-2 flex-wrap">
                          <Badge
                            label={pedido.estadoPedido}
                            variant={pedido.estadoPedido === 'Por Pagar' ? 'warning' : 'primary'}
                            size="sm"
                            dot
                          />
                          {esPrimero && (
                            <Text className="text-warning font-semibold" style={{ fontSize: fontSize.xs }}>
                              ← cliente en caja
                            </Text>
                          )}
                        </View>
                        <Text className="text-gray-400 mt-1" style={{ fontSize: fontSize.xs }}>
                          {pedido.mesero} • {minutosAbert}m abierto
                        </Text>
                      </View>

                      <View className="items-end gap-2">
                        <Text className="text-primary font-bold" style={{ fontSize: fontSize.lg }}>
                          ${pedido.totalCuenta.toLocaleString()}
                        </Text>
                        {esPrimero ? (
                          <Button
                            label="💳 Cobrar"
                            variant="warning"
                            size="sm"
                            loading={loadingIniciar === pedido.pedidoID}
                            onPress={() => handleIniciarCobro(pedido)}
                          />
                        ) : (
                          <Text className="text-gray-400" style={{ fontSize: fontSize.xs }}>
                            En mesa
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>
                );
              })
            )}

            <Button
              label="Cerrar"
              variant="ghost"
              size="lg"
              fullWidth
              onPress={() => setModalVisible(false)}
            />
          </View>
        </View>
      </Modal>
    );
  }

  // ── Render ────────────────────────────────────────

  if (loading) return <LoadingScreen mensaje="Cargando pedidos..." />;

  const porPagar = mesas.filter(m => m.estadoPedido === 'Por Pagar').length;

  return (
    <View className="flex-1 bg-neutral">

      {/* ── Barra superior ───────────────────── */}
      <View className="bg-white px-4 pt-4 pb-3 border-b border-gray-100">
        <View className="flex-row items-center gap-3 mb-3">
          <View>
            <Text className="text-dark font-bold" style={{ fontSize: fontSize.lg }}>
              Pedidos pendientes
            </Text>
            <Text className="text-gray-400" style={{ fontSize: fontSize.xs }}>
              {mesas.length} en total • {porPagar} solicitando cuenta
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleRefresh}
            className="ml-auto bg-neutral p-2 rounded-xl"
          >
            <Ionicons name="refresh" size={18} color="#1B4F72" />
          </TouchableOpacity>
        </View>

        {/* Buscador — solo filtra, no oculta */}
        <View className="flex-row items-center bg-neutral border
                         border-gray-200 rounded-xl px-3 gap-2">
          <Ionicons name="search" size={18} color="#9CA3AF" />
          <TextInput
            className="flex-1 py-3 text-dark"
            style={{ fontSize: fontSize.base }}
            placeholder="Filtrar por mesa o zona..."
            placeholderTextColor="#9CA3AF"
            value={buscar}
            onChangeText={setBuscar}
          />
          {buscar.length > 0 && (
            <TouchableOpacity onPress={() => setBuscar('')}>
              <Ionicons name="close-circle" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Lista ────────────────────────────── */}
      <FlatList
        data={mesasFiltradas}
        keyExtractor={item => item.mesaID}
        contentContainerStyle={{ padding: 16, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#1B4F72']}
          />
        }
        renderItem={renderMesa}
        ListEmptyComponent={
          buscar.trim().length > 0 ? (
            <EmptyState
              icono="🔍"
              titulo="Sin resultados"
              descripcion={`No hay mesas que coincidan con "${buscar}"`}
            />
          ) : (
            <EmptyState
              icono="✅"
              titulo="Todo cobrado"
              descripcion="No hay pedidos activos en este momento"
            />
          )
        }
      />

      {renderModal()}
    </View>
  );
}