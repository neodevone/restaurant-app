// app/(mesero)/pedido/nuevo.tsx

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, TextInput, FlatList,
  TouchableOpacity, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { articulosApi } from '../../../src/api/articulos.api';
import { pedidosApi } from '../../../src/api/pedidos.api';
import { getErrorMessage } from '../../../src/api/client';
import { usePedidoStore } from '../../../src/store/pedido.store';
import { useMesasStore } from '../../../src/store/mesas.store';
import { useResponsive } from '../../../src/hooks/useResponsive';
import { CategoriaTab } from '../../../src/components/pedido/CategoriaTab';
import { ArticuloCard } from '../../../src/components/pedido/ArticuloCard';
import { ResumenPedido } from '../../../src/components/pedido/ResumenPedido';
import { LoadingScreen, LoadingOverlay } from '../../../src/components/ui/LoadingScreen';
import { Articulo, Categoria } from '../../../src/types';
import { ModalCarrito } from '../../../src/components/pedido/ModalCarrito';

export default function NuevoPedidoScreen() {
  const router = useRouter();
  const {
    isTablet, isLandscape, columnasArticulos,
    fontSize, spacing, iconSize, touch, s,
  } = useResponsive();

  // ── ESTO es lo que faltaba ───────────────────────
  // Sin los insets, el contenido anclado abajo queda debajo de
  // la barra de navegación de Android. Era el bug de la
  // presentación.
  const insets = useSafeAreaInsets();

  const {
    mesaSeleccionada,
    items,
    limpiarCarrito,
    totalItems,
    notasGenerales,
    numeroPersonas,
  } = usePedidoStore();

  const { cargarMesas, cambiarEstadoLocal } = useMesasStore();

  // ── Estado local ─────────────────────────────────

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [articulos, setArticulos] = useState<Articulo[]>([]);
  const [articulosFiltrados, setArticulosFiltrados] = useState<Articulo[]>([]);
  const [categoriaActiva, setCategoriaActiva] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [loadingDatos, setLoadingDatos] = useState(true);
  const [loadingEnvio, setLoadingEnvio] = useState(false);
  const [modalCarritoVisible, setModalCarritoVisible] = useState(false);

  const esRonda = !!mesaSeleccionada?.pedidoID;
  const ROJO = '#C0392B';

  // ── Cargar carta ─────────────────────────────────

  useEffect(() => {
    cargarCarta();
  }, []);

  async function cargarCarta() {
    setLoadingDatos(true);
    try {
      const [cats, arts] = await Promise.all([
        articulosApi.listarCategorias(),
        articulosApi.listar(true),
      ]);
      setCategorias(cats);
      setArticulos(arts);
      setArticulosFiltrados(arts);
    } catch {
      Alert.alert('Error', 'No se pudo cargar la carta');
    } finally {
      setLoadingDatos(false);
    }
  }

  // ── Filtros ──────────────────────────────────────

  useEffect(() => {
    filtrar(busqueda, categoriaActiva);
  }, [busqueda, categoriaActiva, articulos]);

  function filtrar(texto: string, catID: number | null) {
    let resultado = articulos;
    if (catID) {
      resultado = resultado.filter(a => a.categoriaID === catID);
    }
    if (texto.trim()) {
      const q = texto.toLowerCase().trim();
      resultado = resultado.filter(a => a.nombre.toLowerCase().includes(q));
    }
    setArticulosFiltrados(resultado);
  }

  function handleCategoria(catID: number | null) {
    setCategoriaActiva(catID);
    setBusqueda('');
  }

  // ── Confirmar pedido o ronda ─────────────────────

  async function handleConfirmar() {
    if (items.length === 0) {
      Alert.alert('Carrito vacío', 'Agrega al menos un artículo');
      return;
    }

    setLoadingEnvio(true);
    try {
      if (esRonda && mesaSeleccionada?.pedidoID) {
        await pedidosApi.agregarRonda(mesaSeleccionada.pedidoID, items);
        Alert.alert(
          '✅ Ronda enviada',
          'Los nuevos ítems fueron enviados a caja',
          [{
            text: 'OK', onPress: () => {
              limpiarCarrito();
              router.back();
            }
          }]
        );
      } else {
        await pedidosApi.abrir({
          mesaID: mesaSeleccionada?.mesaID,
          tipoPedido: mesaSeleccionada ? 'Mesa' : 'Para Llevar',
          numeroPersonas,
          notasGenerales: notasGenerales || undefined,
          items,
        });

        if (mesaSeleccionada) {
          cambiarEstadoLocal(mesaSeleccionada.mesaID, 'Ocupada');
        }

        Alert.alert(
          '✅ Pedido enviado',
          `Pedido enviado a caja correctamente`,
          [{
            text: 'OK', onPress: () => {
              limpiarCarrito();
              cargarMesas();
              router.replace('/(mesero)');
            }
          }]
        );
      }
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setLoadingEnvio(false);
    }
  }

  // Memorizado: sin esto se recrea en cada render y rompe
  // cualquier React.memo que pongas en ArticuloCard.
  const renderArticulo = useCallback(
    ({ item }: { item: Articulo }) => (
      <View style={{ flex: 1 }}>
        <ArticuloCard articulo={item} />
      </View>
    ),
    []
  );

  // ── Render ───────────────────────────────────────

  if (loadingDatos) {
    return <LoadingScreen mensaje="Cargando carta..." />;
  }

  const showSideBySide = isTablet && isLandscape;
  const hayCarrito = totalItems() > 0;

  // Alto de la barra flotante, para que la última fila de la
  // grilla no quede tapada por ella.
  const altoBarraCarrito = touch.grande + spacing.md * 2;

  return (
    <View className="flex-1 bg-neutral">
      <LoadingOverlay visible={loadingEnvio} />

      {/* ── Header ───────────────────────────── */}
      <View style={{
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        flexDirection: 'row', alignItems: 'center',
        gap: spacing.sm,
      }}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={12}
          style={{
            backgroundColor: '#F5F5F5',
            width: touch.comodo, height: touch.comodo,
            borderRadius: s(12),
            alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Ionicons name="arrow-back" size={iconSize.lg} color="#1C2833" />
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={{
            color: '#1C2833', fontWeight: 'bold', fontSize: fontSize.lg,
          }} allowFontScaling={false}>
            {esRonda ? 'Nueva ronda' : 'Nuevo pedido'}
          </Text>
          <Text style={{
            color: '#9CA3AF', fontSize: fontSize.xs,
          }} allowFontScaling={false}>
            {mesaSeleccionada
              ? `${mesaSeleccionada.alias} • ${mesaSeleccionada.zonaNombre}`
              : 'Para llevar'}
          </Text>
        </View>

        {/* Contador carrito */}
        {!showSideBySide && hayCarrito && (
          <View style={{
            backgroundColor: ROJO,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs,
            borderRadius: s(12),
          }}>
            <Text style={{
              color: '#fff', fontWeight: 'bold', fontSize: fontSize.sm,
            }} allowFontScaling={false}>
              {totalItems()} en pedido
            </Text>
          </View>
        )}
      </View>

      {/* ── Layout principal ─────────────────── */}
      <View style={{
        flex: 1,
        flexDirection: showSideBySide ? 'row' : 'column',
      }}>

        {/* ── Panel carta ──────────────────────── */}
        <View style={{ flex: 1 }}>

          {/* Buscador — fijo */}
          <View style={{
            paddingHorizontal: spacing.md,
            paddingTop: spacing.sm,
            paddingBottom: spacing.xs,
          }}>
            <View style={{
              flexDirection: 'row', alignItems: 'center',
              backgroundColor: '#fff', borderRadius: s(12),
              borderWidth: 1.5, borderColor: '#e0e0e0',
              paddingHorizontal: spacing.md,
              height: touch.comodo,
              gap: spacing.sm,
            }}>
              <Ionicons name="search" size={iconSize.md} color="#9CA3AF" />
              <TextInput
                style={{
                  flex: 1, height: '100%',
                  fontSize: fontSize.base, color: '#1a1a1a',
                }}
                placeholder="Buscar en la carta..."
                placeholderTextColor="#9CA3AF"
                value={busqueda}
                onChangeText={setBusqueda}
                allowFontScaling={false}
              />
              {busqueda.length > 0 && (
                <TouchableOpacity onPress={() => setBusqueda('')} hitSlop={16}>
                  <Ionicons name="close-circle" size={iconSize.md} color="#9CA3AF" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Categorías — altura escalada.
              Antes era 52 fijo y con el factor de tablet el
              contenido no cabía: por eso se veían cortadas. */}
          <View style={{ height: touch.comodo + spacing.md }}>
            <CategoriaTab
              categorias={categorias}
              seleccionada={categoriaActiva}
              onSeleccionar={handleCategoria}
            />
          </View>

          {/* Grid de artículos */}
          <FlatList
            data={articulosFiltrados}
            keyExtractor={item => String(item.articuloID)}
            numColumns={columnasArticulos}
            key={`cols-${columnasArticulos}`}
            renderItem={renderArticulo}
            contentContainerStyle={{
              padding: spacing.sm,
              // Espacio para que la última fila no quede debajo
              // de la barra del carrito.
              paddingBottom: spacing.sm +
                (!showSideBySide && hayCarrito ? altoBarraCarrito + insets.bottom : 0),
            }}
            columnWrapperStyle={
              columnasArticulos > 1
                ? { gap: spacing.sm, marginBottom: spacing.sm }
                : undefined
            }
            // Rendimiento en la tablet de 2GB
            removeClippedSubviews
            initialNumToRender={9}
            maxToRenderPerBatch={6}
            windowSize={5}
            updateCellsBatchingPeriod={60}
            ListEmptyComponent={
              <View style={{ paddingVertical: s(64), alignItems: 'center' }}>
                <Text style={{ fontSize: s(48) }}>🔍</Text>
                <Text style={{
                  color: '#9CA3AF', marginTop: spacing.sm,
                  fontSize: fontSize.base,
                }} allowFontScaling={false}>
                  No se encontraron artículos
                </Text>
              </View>
            }
          />
        </View>

        {/* ── Panel resumen — tablet landscape ─── */}
        {showSideBySide && (
          <View style={{
            width: s(320),
            borderLeftWidth: 1, borderLeftColor: '#e5e7eb',
          }}>
            <ResumenPedido
              onConfirmar={handleConfirmar}
              loading={loadingEnvio}
              esRonda={esRonda}
            />
          </View>
        )}
      </View>

      {/* ── Barra del carrito — móvil / portrait ── */}
      {!showSideBySide && hayCarrito && (
        <View style={{
          backgroundColor: '#fff',
          borderTopWidth: 1, borderTopColor: '#f0f0f0',
          paddingHorizontal: spacing.md,
          paddingTop: spacing.md,
          // La clave: respeta la barra de navegación de Android.
          paddingBottom: spacing.md + insets.bottom,
        }}>
          <TouchableOpacity
            onPress={() => setModalCarritoVisible(true)}
            style={{
              backgroundColor: ROJO,
              borderRadius: s(16),
              height: touch.grande,
              flexDirection: 'row', alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: spacing.lg,
              elevation: 4,
            }}
          >
            <View style={{
              backgroundColor: 'rgba(255,255,255,0.25)',
              borderRadius: s(10),
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xs,
              minWidth: s(32), alignItems: 'center',
            }}>
              <Text style={{
                color: '#fff', fontWeight: 'bold', fontSize: fontSize.base,
              }} allowFontScaling={false}>
                {totalItems()}
              </Text>
            </View>
            <Text style={{
              color: '#fff', fontWeight: 'bold', fontSize: fontSize.md,
            }} allowFontScaling={false}>
              Ver mi pedido
            </Text>
            <Ionicons name="cart" size={iconSize.lg} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      <ModalCarrito
        visible={modalCarritoVisible}
        onCerrar={() => setModalCarritoVisible(false)}
        onConfirmar={() => {
          setModalCarritoVisible(false);
          handleConfirmar();
        }}
        loading={loadingEnvio}
        esRonda={esRonda}
      />
    </View>
  );
}