// app/(mesero)/index.tsx

import React, { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  View, Text, TouchableOpacity, Modal, Alert, Image
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useMesasStore } from '../../src/store/mesas.store';
import { usePedidoStore } from '../../src/store/pedido.store';
import { useResponsive } from '../../src/hooks/useResponsive';
import { mesasApi } from '../../src/api/mesas.api';
import { MapaMesas } from '../../src/components/mesas/MapaMesas';
import { LoadingOverlay } from '../../src/components/ui/LoadingScreen';
import { Mesa, Zona } from '../../src/types';
import { useSocket } from '../../src/hooks/useSocket';
import { mostrarAviso } from '../../src/utils/mensajes';

// Mismo tono que la franja de estado, para el botón "Tomar
// pedido". TODO: reemplazar por el verde real de las tarjetas de
// mesa (MesaCard / theme) — este es un placeholder.
const VERDE_LIBRE = '#1E8449';

export default function MapaMesasScreen() {
  const router = useRouter();
  const { fontSize, spacing, iconSize, s, isTablet, width } = useResponsive();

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

  // Mesa ocupada con pedido activo → directo al detalle del
  // pedido, sin modal intermedio. Ahí mismo se ve, se cancela y
  // se agregan más ítems (con el chequeo de dueño que ya vive en
  // esa pantalla). Un tap menos, y un solo lugar donde mantener
  // la lógica de edición en vez de dos.
  //
  // Mesa Libre o Sucia sí necesitan el modal: ahí se decide algo
  // (tomar pedido / liberar mesa), no se consulta algo existente.
  function handleMesaPress(mesa: Mesa) {
    if (mesa.estado === 'Ocupada' && mesa.pedidoID) {
      router.push(`/pedido/${mesa.pedidoID}` as any);
      return;
    }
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
      mostrarAviso(err, { titulo: 'No se pudo cambiar el estado' });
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

  // ── Modal ─────────────────────────────────────────
  // Ahora solo cubre mesa Libre (tomar pedido) y mesa Sucia
  // (marcar disponible). Mesa Ocupada nunca llega aquí — ver
  // handleMesaPress.
  //
  // El contenido va en un componente aparte porque un <Modal> de
  // React Native monta su contenido en una ventana nativa
  // separada: useSafeAreaInsets() ahí adentro necesita su propio
  // SafeAreaProvider, si no da 0 y "Cerrar" queda debajo de la
  // barra de navegación (mismo fix que ModalCarrito.tsx).
  return (
    <View style={{ flex: 1, backgroundColor: '#F5F5F5' }}>

      {/* ── Barra superior ───────────────────── */}
      <View style={{
        backgroundColor: '#fff',
        paddingHorizontal: spacing.md,
        paddingTop: spacing.md,
        paddingBottom: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
      }}>
        {/* Título */}
        <Text style={{
          fontSize: fontSize.lg, fontWeight: 'bold',
          color: '#1a1a1a', marginBottom: spacing.sm,
        }} allowFontScaling={false}>
          Mapa de Mesas
        </Text>

        {/* Fila: chips de estado + botón mis pedidos */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {[
            { estado: 'Libre',   color: '#1E8449', bg: '#F0FFF4', label: 'Libres' },
            { estado: 'Ocupada', color: '#C0392B', bg: '#FFF5F5', label: 'Ocupadas' },
            { estado: 'Sucia',   color: '#6B7280', bg: '#F3F4F6', label: 'Sucias' },
          ].map(({ estado, color, bg, label }) => {
            const count = mesas.filter(m => m.estado === estado).length;
            if (count === 0) return null;
            return (
              <View key={estado} style={{
                flexDirection: 'row', alignItems: 'center',
                backgroundColor: bg,
                paddingHorizontal: spacing.sm,
                paddingVertical: spacing.xs,
                borderRadius: s(20), borderWidth: 1,
                borderColor: color + '40', gap: spacing.xs,
              }}>
                <View style={{
                  width: s(8), height: s(8), borderRadius: s(4),
                  backgroundColor: color,
                }} />
                <Text style={{
                  fontSize: fontSize.xs, fontWeight: '600', color,
                }} allowFontScaling={false}>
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
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
              borderRadius: s(20), gap: spacing.xs,
              marginLeft: 'auto',
            }}
          >
            <Ionicons name="list" size={iconSize.sm} color="#fff" />
            <Text style={{
              fontSize: fontSize.xs, fontWeight: '600', color: '#fff',
            }} allowFontScaling={false}>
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

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={cerrarModal}
      >
        <SafeAreaProvider>
          <ModalMesaAcciones
            mesa={mesaSelected}
            loadingAccion={loadingAccion}
            onCerrar={cerrarModal}
            onTomarPedido={handleNuevoPedido}
            onMarcarLibre={marcarComoLibre}
          />
        </SafeAreaProvider>
      </Modal>
    </View>
  );
}

// ============================================================
//  Contenido del modal de mesa Libre / Sucia.
//  Componente aparte: ver nota arriba sobre useSafeAreaInsets()
//  dentro de un <Modal>.
// ============================================================
interface ModalMesaAccionesProps {
  mesa:            Mesa | null;
  loadingAccion:   boolean;
  onCerrar:        () => void;
  onTomarPedido:   () => void;
  onMarcarLibre:   () => void;
}

function ModalMesaAcciones({
  mesa, loadingAccion, onCerrar, onTomarPedido, onMarcarLibre,
}: ModalMesaAccionesProps) {
  const { fontSize, spacing, iconSize, s } = useResponsive();
  const insets = useSafeAreaInsets();

  if (!mesa) return null;

  const esLibre = mesa.estado === 'Libre';
  const esSucia = mesa.estado === 'Sucia';

  // Piso mínimo: si el ROM reporta 0 pero la barra sigue
  // visible, igual queda aire suficiente bajo "Cerrar".
  const espacioInferior = Math.max(insets.bottom, s(16)) + spacing.md;

  const botonBase = {
    borderRadius: s(16),
    height: s(52),
    alignItems: 'center' as const,
    flexDirection: 'row' as const,
    justifyContent: 'center' as const,
    gap: spacing.sm,
  };

  return (
    <TouchableOpacity
      style={{
        flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
      }}
      activeOpacity={1}
      onPress={onCerrar}
    >
      <TouchableOpacity activeOpacity={1}>
        <View style={{
          backgroundColor: '#fff',
          borderTopLeftRadius: s(28),
          borderTopRightRadius: s(28),
          paddingBottom: espacioInferior,
          overflow: 'hidden',
        }}>
          <LoadingOverlay visible={loadingAccion} />

          {/* ── Franja de color superior ─────── */}
          <View style={{
            backgroundColor: esLibre ? VERDE_LIBRE : '#6B7280',
            paddingTop: spacing.md,
            paddingBottom: spacing.lg,
            paddingHorizontal: spacing.lg,
            alignItems: 'center',
          }}>
            {/* Handle */}
            <View style={{
              width: s(40), height: s(4), borderRadius: s(2),
              backgroundColor: 'rgba(255,255,255,0.4)',
              marginBottom: spacing.md,
            }} />

            <Image
              source={require('../../assets/mesa-de-comedor.png')}
              style={{
                width: s(72),
                height: s(72),
                marginBottom: spacing.xs,
                tintColor: 'rgba(255,255,255,0.9)',
              }}
              resizeMode="contain"
            />

            {/* Nombre mesa */}
            <Text style={{
              fontSize: fontSize.xl, fontWeight: 'bold',
              color: '#fff', marginBottom: spacing.xs,
            }} allowFontScaling={false}>
              {mesa.alias}
            </Text>

            {/* Zona */}
            <Text style={{
              fontSize: fontSize.sm, color: 'rgba(255,255,255,0.75)',
            }} allowFontScaling={false}>
              {mesa.zonaNombre} • Cap. {mesa.capacidad} personas
            </Text>

            {/* Estado chip */}
            <View style={{
              marginTop: spacing.sm,
              backgroundColor: 'rgba(255,255,255,0.2)',
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
              borderRadius: s(20),
            }}>
              <Text style={{
                color: '#fff', fontWeight: '600', fontSize: fontSize.sm,
              }} allowFontScaling={false}>
                {esLibre ? '● Disponible' : '● Lista para limpiar'}
              </Text>
            </View>
          </View>

          {/* ── Botones de acción ─────────────── */}
          <View style={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            gap: spacing.sm,
          }}>

            {esLibre && (
              <TouchableOpacity
                onPress={onTomarPedido}
                style={{ ...botonBase, backgroundColor: VERDE_LIBRE, elevation: 4 }}
              >
                <Text style={{ fontSize: fontSize.lg }}>📝</Text>
                <Text style={{
                  color: '#fff', fontSize: fontSize.base, fontWeight: 'bold',
                }} allowFontScaling={false}>
                  Tomar pedido
                </Text>
              </TouchableOpacity>
            )}

            {esSucia && (
              <TouchableOpacity
                onPress={onMarcarLibre}
                style={{ ...botonBase, backgroundColor: VERDE_LIBRE, elevation: 4 }}
              >
                <Text style={{ fontSize: fontSize.lg }}>✅</Text>
                <Text style={{
                  color: '#fff', fontSize: fontSize.base, fontWeight: 'bold',
                }} allowFontScaling={false}>
                  Mesa disponible
                </Text>
              </TouchableOpacity>
            )}

            {/* Cerrar */}
            <TouchableOpacity
              onPress={onCerrar}
              style={{
                borderRadius: s(16),
                height: s(44),
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#f5f5f5',
              }}
            >
              <Text style={{
                color: '#888', fontSize: fontSize.sm, fontWeight: '500',
              }} allowFontScaling={false}>
                Cerrar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}