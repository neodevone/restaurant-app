// app/(mesero)/pedido/nuevo.tsx

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, TextInput, FlatList,
  TouchableOpacity, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { articulosApi } from '../../../src/api/articulos.api';
import { pedidosApi } from '../../../src/api/pedidos.api';
import { explicarError } from '../../../src/utils/mensajes';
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
    idEnvioActual,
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
    } catch (err) {
      const a = explicarError(err);
      Alert.alert(
        a.tipo === 'sinConexion' ? a.titulo : 'No se pudo cargar la carta',
        a.tipo === 'sinConexion' ? a.mensaje : 'Revisa la conexión y vuelve a entrar a esta pantalla.'
      );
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

  // Candado contra doble toque: el estado de React (loadingEnvio) tarda un
  // render en aplicarse, una referencia no.
  const enviandoRef = useRef(false);

  async function handleConfirmar() {
    if (enviandoRef.current) return;
    if (items.length === 0) {
      Alert.alert('Carrito vacío', 'Agrega al menos un artículo');
      return;
    }

    enviandoRef.current = true;
    setLoadingEnvio(true);

    // El mismo idEnvio en todos los intentos de este carrito: si un envío
    // anterior llegó pero se perdió la respuesta, el servidor lo reconoce
    // y no lo registra dos veces.
    const idEnvio = idEnvioActual();
    const esRondaAhora = esRonda && !!mesaSeleccionada?.pedidoID;
    const mesa = mesaSeleccionada;

    const terminar = (titulo: string, mensaje: string) => {
      Alert.alert(titulo, mensaje, [{
        text: 'Listo', onPress: () => {
          // Se limpia al salir (no antes): limpiar quita la mesa
          // seleccionada y la pantalla de fondo cambiaría a "Para llevar".
          limpiarCarrito();
          if (esRondaAhora) router.back();
          else { cargarMesas(); router.replace('/(mesero)'); }
        },
      }], { cancelable: false });
    };

    try {
      if (esRondaAhora) {
        const r = await pedidosApi.agregarRonda(mesa!.pedidoID!, items, idEnvio);
        terminar(
          '✅ Ronda enviada',
          r.repetido
            ? 'Estos productos ya estaban en caja. No se enviaron dos veces.'
            : 'Los productos fueron enviados a caja.'
        );
      } else {
        const p = await pedidosApi.abrir({
          mesaID: mesa?.mesaID,
          tipoPedido: mesa ? 'Mesa' : 'Para Llevar',
          numeroPersonas,
          notasGenerales: notasGenerales || undefined,
          items,
          idEnvio,
        });
        if (mesa) cambiarEstadoLocal(mesa.mesaID, 'Ocupada');
        terminar(
          '✅ Pedido enviado',
          p.repetido
            ? 'Este pedido ya estaba en caja. No se envió dos veces.'
            : 'El pedido fue enviado a caja.'
        );
      }
    } catch (err) {
      const aviso = explicarError(err);
      if (aviso.tipo === 'yaRegistrado') {
        // El servidor ya tenía estos productos: para el mesero es un éxito
        terminar('✅ ' + aviso.titulo, aviso.mensaje);
      } else if (aviso.tipo === 'mesaOcupada' || aviso.tipo === 'cuentaCerrada') {
        Alert.alert(aviso.titulo, aviso.mensaje, [{
          text: 'Entendido', onPress: () => { cargarMesas(); },
        }]);
      } else if (aviso.tipo === 'sinConexion') {
        Alert.alert(aviso.titulo, aviso.mensaje, [
          { text: 'Más tarde', style: 'cancel' },
          // Reintentar usa el MISMO idEnvio: si ya había llegado, no se duplica
          { text: 'Reintentar', onPress: () => { setTimeout(handleConfirmar, 0); } },
        ]);
      } else {
        Alert.alert(aviso.titulo, aviso.mensaje);
      }
    } finally {
      enviandoRef.current = false;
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