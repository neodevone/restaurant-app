// app/(mesero)/index.tsx

import React, { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  View, Text, TouchableOpacity, Modal, Alert, Image
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMesasStore } from '../../src/store/mesas.store';
import { usePedidoStore } from '../../src/store/pedido.store';
import { useResponsive } from '../../src/hooks/useResponsive';
import { mesasApi } from '../../src/api/mesas.api';
import { pedidosApi } from '../../src/api/pedidos.api';
import { MapaMesas } from '../../src/components/mesas/MapaMesas';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { LoadingOverlay } from '../../src/components/ui/LoadingScreen';
import { Mesa, Zona, EstadoMesa } from '../../src/types';
import { useSocket } from '../../src/hooks/useSocket';

export default function MapaMesasScreen() {
  const router = useRouter();
  const { fontSize } = useResponsive();

  const { mesas, isLoading, cargarMesas, cambiarEstadoLocal } = useMesasStore();
  const { seleccionarMesa, limpiarCarrito } = usePedidoStore();

  const [zonas, setZonas] = useState<Zona[]>([]);
  const [mesaSelectedID, setMesaSelectedID] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [loadingAccion, setLoadingAccion] = useState(false);

  const mesaSelected = mesaSelectedID
    ? mesas.find(m => m.mesaID === mesaSelectedID) ?? null
    : null;

  // ── Cargar datos ─────────────────────────────────
  useFocusEffect(
    useCallback(() => { cargarDatos(); }, [])
  );

  useSocket('SALA', {
    onMesaActualizada: () => cargarMesas()
  });

  async function cargarDatos() {
    await cargarMesas();
    try {
      const z = await mesasApi.listarZonas();
      setZonas(z);
    } catch { }
  }

  // ── Acciones ──────────────────────────────────────
  function handleMesaPress(mesa: Mesa) {
    setMesaSelectedID(mesa.mesaID);
    setModalVisible(true);
  }

  function cerrarModal() {
    setMesaSelectedID(null);
    setModalVisible(false);
  }

  async function marcarComoLibre() {
    if (!mesaSelected) return;
    setLoadingAccion(true);
    try {
      await mesasApi.cambiarEstado(mesaSelected.mesaID, 'Libre');
      cambiarEstadoLocal(mesaSelected.mesaID, 'Libre');
      cerrarModal();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message ?? 'No se pudo cambiar el estado');
    } finally {
      setLoadingAccion(false);
    }
  }

  async function handleNuevoPedido() {
    if (!mesaSelected) return;
    limpiarCarrito();
    seleccionarMesa({ ...mesaSelected, pedidoID: undefined });
    cerrarModal();
    router.push('/pedido/nuevo');
  }

  async function handleVerPedido() {
    if (!mesaSelected?.pedidoID) return;
    cerrarModal();
    router.push(`/pedido/${mesaSelected.pedidoID}` as any);
  }

  function handleAgregarItems() {
    if (!mesaSelected) return;
    seleccionarMesa(mesaSelected);
    cerrarModal();
    router.push('/pedido/nuevo' as any);
  }

  async function handleCancelarPedido() {
    if (!mesaSelected?.pedidoID) return;
    Alert.alert(
      '❌ Cancelar pedido',
      `¿Seguro que quieres cancelar el pedido de ${mesaSelected.alias}?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, cancelar', style: 'destructive',
          onPress: async () => {
            setLoadingAccion(true);
            try {
              await pedidosApi.cancelar(mesaSelected.pedidoID!);
              cambiarEstadoLocal(mesaSelected.mesaID, 'Sucia');
              cerrarModal();
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message ?? 'No se pudo cancelar');
            } finally {
              setLoadingAccion(false);
            }
          },
        },
      ]
    );
  }

  // ── Config visual por estado ──────────────────────
  const estadoConfig: Record<EstadoMesa, {
    color: string; bg: string;
    badgeVariant: 'success' | 'primary' | 'warning' | 'danger' | 'neutral';
    label: string; emoji: string;
  }> = {
    'Libre': { color: 'text-success', bg: 'bg-green-50', badgeVariant: 'success', label: 'Libre', emoji: '🟢' },
    'Ocupada': { color: 'text-red-600', bg: 'bg-red-50', badgeVariant: 'danger', label: 'Ocupada', emoji: '🔴' },
    'Sucia': { color: 'text-gray-500', bg: 'bg-gray-100', badgeVariant: 'neutral', label: 'Sucia', emoji: '⚫' },
    'Reservada': { color: 'text-yellow-600', bg: 'bg-yellow-50', badgeVariant: 'warning', label: 'Reservada', emoji: '🟡' },
  };

  // ── Modal ─────────────────────────────────────────
  function renderModalAcciones() {
    if (!mesaSelected) return null;
    const esLibre = mesaSelected.estado === 'Libre';
    const esOcupada = mesaSelected.estado === 'Ocupada';
    const esSucia = mesaSelected.estado === 'Sucia';

    return (
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={cerrarModal}
      >
        <TouchableOpacity
          style={{
            flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'flex-end'
          }}
          activeOpacity={1}
          onPress={cerrarModal}
        >
          <TouchableOpacity activeOpacity={1}>
            <View style={{
              backgroundColor: '#fff',
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingBottom: 34,
              overflow: 'hidden',
            }}>
              <LoadingOverlay visible={loadingAccion} />

              {/* ── Franja de color superior ─────── */}
              <View style={{
                backgroundColor: esLibre ? '#1E8449' : esOcupada ? '#C0392B' : '#6B7280',
                paddingTop: 20, paddingBottom: 28,
                paddingHorizontal: 24,
                alignItems: 'center',
              }}>
                {/* Handle */}
                <View style={{
                  width: 40, height: 4, borderRadius: 2,
                  backgroundColor: 'rgba(255,255,255,0.4)',
                  marginBottom: 16,
                }} />

                {/* Icono grande 
                <Text style={{ fontSize: 52, marginBottom: 8 }}>
                  {esLibre ? '🍴' : esOcupada ? '🍽️' : '🧹'}
                </Text>
                */}

                {/* Icono grande */}
                <Image
                  source={require('../../assets/mesa-de-comedor.png')}
                  style={{
                    width: 85,
                    height: 85,
                    marginBottom: 4,
                    tintColor: 'rgba(255,255,255,0.9)',  // ← pone la imagen en blanco
                  }}
                  resizeMode="contain"
                />

                {/* Nombre mesa */}
                <Text style={{
                  fontSize: 26, fontWeight: 'bold',
                  color: '#fff', marginBottom: 4,
                }}>
                  {mesaSelected.alias}
                </Text>

                {/* Zona */}
                <Text style={{
                  fontSize: 13, color: 'rgba(255,255,255,0.75)',
                }}>
                  {mesaSelected.zonaNombre} • Cap. {mesaSelected.capacidad} personas
                </Text>

                {/* Estado chip */}
                <View style={{
                  marginTop: 10,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  paddingHorizontal: 14, paddingVertical: 5,
                  borderRadius: 20,
                }}>
                  <Text style={{
                    color: '#fff', fontWeight: '600', fontSize: 13
                  }}>
                    {esLibre ? '● Disponible' : esOcupada ? '● Ocupada' : '● Lista para limpiar'}
                  </Text>
                </View>
              </View>

              {/* ── Info pedido si está ocupada ──── */}
              {esOcupada && mesaSelected.numeroPedido && (
                <View style={{
                  flexDirection: 'row',
                  marginHorizontal: 20, marginTop: 16,
                  backgroundColor: '#FFF5F5',
                  borderRadius: 14, padding: 14, gap: 16,
                  alignItems: 'center',
                }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, color: '#999', marginBottom: 2 }}>
                      PEDIDO ACTIVO
                    </Text>
                    <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#1a1a1a' }}>
                      #{mesaSelected.numeroPedido}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, color: '#999', marginBottom: 2 }}>
                      MESERO
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#1a1a1a' }}>
                      {mesaSelected.mesero?.split(' ')[0]}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, color: '#999', marginBottom: 2 }}>
                      TOTAL
                    </Text>
                    <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#C0392B' }}>
                      ${mesaSelected.totalCuenta?.toLocaleString() ?? 0}
                    </Text>
                  </View>
                </View>
              )}

              {/* ── Botones de acción ─────────────── */}
              <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 10 }}>

                {esLibre && (
                  <TouchableOpacity
                    onPress={handleNuevoPedido}
                    style={{
                      backgroundColor: '#1E8449',
                      borderRadius: 16, paddingVertical: 16,
                      alignItems: 'center', flexDirection: 'row',
                      justifyContent: 'center', gap: 8,
                      shadowColor: '#C0392B',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.3, shadowRadius: 8,
                      elevation: 5,
                    }}
                  >
                    <Text style={{ fontSize: 20 }}>📝</Text>
                    <Text style={{
                      color: '#fff', fontSize: 16, fontWeight: 'bold'
                    }}>
                      Tomar pedido
                    </Text>
                  </TouchableOpacity>
                )}

                {esOcupada && (
                  <>
                    <TouchableOpacity
                      onPress={handleVerPedido}
                      style={{
                        backgroundColor: '#C0392B',
                        borderRadius: 16, paddingVertical: 14,
                        alignItems: 'center', flexDirection: 'row',
                        justifyContent: 'center', gap: 8,
                        shadowColor: '#C0392B',
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.3, shadowRadius: 8,
                        elevation: 5,
                      }}
                    >
                      <Text style={{ fontSize: 18 }}>📋</Text>
                      <Text style={{ color: '#fff', fontSize: 15, fontWeight: 'bold' }}>
                        Ver pedido activo
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={handleAgregarItems}
                      style={{
                        backgroundColor: '#f5f5f5',
                        borderRadius: 16, paddingVertical: 14,
                        alignItems: 'center', flexDirection: 'row',
                        justifyContent: 'center', gap: 8,
                        borderWidth: 1, borderColor: '#e0e0e0',
                      }}
                    >
                      <Text style={{ fontSize: 18 }}>➕</Text>
                      <Text style={{ color: '#1a1a1a', fontSize: 15, fontWeight: '600' }}>
                        Agregar más ítems
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={handleCancelarPedido}
                      style={{
                        borderRadius: 16, paddingVertical: 14,
                        alignItems: 'center', flexDirection: 'row',
                        justifyContent: 'center', gap: 8,
                        borderWidth: 1.5, borderColor: '#C0392B',
                      }}
                    >
                      <Text style={{ fontSize: 16 }}>❌</Text>
                      <Text style={{ color: '#C0392B', fontSize: 15, fontWeight: '600' }}>
                        Cancelar pedido
                      </Text>
                    </TouchableOpacity>
                  </>
                )}

                {esSucia && (
                  <TouchableOpacity
                    onPress={marcarComoLibre}
                    style={{
                      backgroundColor: '#1E8449',
                      borderRadius: 16, paddingVertical: 16,
                      alignItems: 'center', flexDirection: 'row',
                      justifyContent: 'center', gap: 8,
                    }}
                  >
                    <Text style={{ fontSize: 20 }}>✅</Text>
                    <Text style={{ color: '#fff', fontSize: 16, fontWeight: 'bold' }}>
                      Mesa disponible
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Cerrar */}
                <TouchableOpacity
                  onPress={cerrarModal}
                  style={{
                    borderRadius: 16, paddingVertical: 12,
                    alignItems: 'center',
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  <Text style={{ color: '#888', fontSize: 14, fontWeight: '500' }}>
                    Cerrar
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    );
  }

  // ── Render ────────────────────────────────────────
  return (
    <View style={{ flex: 1, backgroundColor: '#F5F5F5' }}>

      {/* ── Barra superior ───────────────────── */}
      <View style={{
        backgroundColor: '#fff',
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
      }}>
        {/* Título */}
        <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 10 }}>
          Mapa de Mesas
        </Text>

        {/* Fila: chips de estado + botón mis pedidos */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {[
            { estado: 'Libre', color: '#1E8449', bg: '#F0FFF4', label: 'Libres' },
            { estado: 'Ocupada', color: '#C0392B', bg: '#FFF5F5', label: 'Ocupadas' },
            { estado: 'Sucia', color: '#6B7280', bg: '#F3F4F6', label: 'Sucias' },
          ].map(({ estado, color, bg, label }) => {
            const count = mesas.filter(m => m.estado === estado).length;
            if (count === 0) return null;
            return (
              <View key={estado} style={{
                flexDirection: 'row', alignItems: 'center',
                backgroundColor: bg,
                paddingHorizontal: 10, paddingVertical: 5,
                borderRadius: 20, borderWidth: 1,
                borderColor: color + '40', gap: 5,
              }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
                <Text style={{ fontSize: 12, fontWeight: '600', color }}>
                  {count} {label}
                </Text>
              </View>
            );
          })}

          {/* Botón Mis pedidos — al final de la fila */}
          <TouchableOpacity
            onPress={() => router.push('/(mesero)/mis-pedidos' as any)}
            style={{
              flexDirection: 'row', alignItems: 'center',
              backgroundColor: '#C0392B',
              paddingHorizontal: 12, paddingVertical: 6,
              borderRadius: 20, gap: 5,
              marginLeft: 'auto',
            }}
          >
            <Ionicons name="list" size={13} color="#fff" />
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#fff' }}>
              Mis pedidos
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Mapa ─────────────────────────────── */}
      <MapaMesas
        mesas={mesas}
        zonas={zonas}
        isLoading={isLoading}
        onRefresh={cargarDatos}
        onMesaPress={handleMesaPress}
        mesaSelected={mesaSelectedID}
      />

      {renderModalAcciones()}
    </View>
  );
}