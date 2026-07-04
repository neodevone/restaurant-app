// app/(mesero)/pedido/nuevo.tsx

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, TextInput, FlatList,
  TouchableOpacity, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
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
  const { isTablet, isLandscape, columnasArticulos, fontSize } = useResponsive();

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

  //Modal para el carrito
  const [modalCarritoVisible, setModalCarritoVisible] = useState(false);

  // Determinar si es ronda adicional o pedido nuevo
  const esRonda = !!mesaSeleccionada?.pedidoID;
  
  // Color rojo para el botón flotante, definido aquí para mantener consistencia y facilitar cambios futuros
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
      resultado = resultado.filter(a =>
        a.nombre.toLowerCase().includes(q)
      );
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
        // Agregar ronda al pedido existente
        await pedidosApi.agregarRonda(mesaSeleccionada.pedidoID, items);
        Alert.alert(
          '✅ Ronda enviada',
          'Los nuevos ítems fueron enviados a cocina',
          [{
            text: 'OK', onPress: () => {
              limpiarCarrito();
              router.back();
            }
          }]
        );
      } else {
        // Crear pedido nuevo
        await pedidosApi.abrir({
          mesaID: mesaSeleccionada?.mesaID,
          tipoPedido: mesaSeleccionada ? 'Mesa' : 'Para Llevar',
          numeroPersonas,
          notasGenerales: notasGenerales || undefined,
          items,
        });

        // Actualizar estado de la mesa localmente
        if (mesaSeleccionada) {
          cambiarEstadoLocal(mesaSeleccionada.mesaID, 'Ocupada');
        }

        Alert.alert(
          '✅ Pedido enviado',
          `Pedido enviado a cocina correctamente`,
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

  // ── Render ───────────────────────────────────────

  if (loadingDatos) {
    return <LoadingScreen mensaje="Cargando carta..." />;
  }

  const showSideBySide = isTablet && isLandscape;

  return (
    <View className="flex-1 bg-neutral">
      <LoadingOverlay visible={loadingEnvio} />

      {/* ── Header ───────────────────────────── */}
      <View className="bg-white border-b border-gray-100
                       px-4 py-3 flex-row items-center gap-3">
        <TouchableOpacity
          onPress={() => router.back()}
          className="bg-neutral p-2 rounded-xl"
        >
          <Ionicons name="arrow-back" size={22} color="#1C2833" />
        </TouchableOpacity>

        <View className="flex-1">
          <Text
            className="text-dark font-bold"
            style={{ fontSize: fontSize.lg }}
          >
            {esRonda ? 'Nueva ronda' : 'Nuevo pedido'}
          </Text>
          <Text
            className="text-gray-400"
            style={{ fontSize: fontSize.xs }}
          >
            {mesaSeleccionada
              ? `${mesaSeleccionada.alias} • ${mesaSeleccionada.zonaNombre}`
              : 'Para llevar'
            }
          </Text>
        </View>

        {/* Contador carrito móvil */}
        {!showSideBySide && totalItems() > 0 && (
          <View className="bg-primary px-3 py-1 rounded-xl">
            <Text className="text-white font-bold"
              style={{ fontSize: fontSize.sm }}
            >
              {totalItems()} en pedido
            </Text>
          </View>
        )}
      </View>

      {/* ── Layout principal ─────────────────── */}
      <View className={`flex-1 ${showSideBySide ? 'flex-row' : 'flex-col'}`}>

        {/* ── Panel carta ──────────────────────── */}
        <View style={{ flex: 1 }}>

          {/* Buscador — FIJO, no hace parte del scroll */}
          <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 }}>
            <View style={{
              flexDirection: 'row', alignItems: 'center',
              backgroundColor: '#fff', borderRadius: 12,
              borderWidth: 1.5, borderColor: '#e0e0e0',
              paddingHorizontal: 12, gap: 8,
            }}>
              <Ionicons name="search" size={18} color="#9CA3AF" />
              <TextInput
                style={{
                  flex: 1, paddingVertical: 12,
                  fontSize: fontSize.sm, color: '#1a1a1a'
                }}
                placeholder="Buscar en la carta..."
                placeholderTextColor="#9CA3AF"
                value={busqueda}
                onChangeText={setBusqueda}
              />
              {busqueda.length > 0 && (
                <TouchableOpacity onPress={() => setBusqueda('')}>
                  <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Categorías — FIJAS, altura fija */}
          <View style={{ height: 52 }}>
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
            contentContainerStyle={{ padding: 12 }}
            columnWrapperStyle={
              columnasArticulos > 1
                ? { gap: 12, marginBottom: 12 }
                : undefined
            }
            renderItem={({ item }) => (
              <View style={{ flex: 1 }}>
                <ArticuloCard articulo={item} />
              </View>
            )}
            ListEmptyComponent={
              <View style={{ paddingVertical: 64, alignItems: 'center' }}>
                <Text style={{ fontSize: 48 }}>🔍</Text>
                <Text style={{
                  color: '#9CA3AF', marginTop: 12,
                  fontSize: fontSize.base
                }}>
                  No se encontraron artículos
                </Text>
              </View>
            }
          />
        </View>

        {/* ── Panel resumen — tablet landscape ─── */}
        {showSideBySide && (
          <View className="w-80 border-l border-gray-200">
            <ResumenPedido
              onConfirmar={handleConfirmar}
              loading={loadingEnvio}
              esRonda={esRonda}
            />
          </View>
        )}
      </View>

      {/* ── Botón flotante resumen — móvil / portrait ── */}
      {!showSideBySide && totalItems() > 0 && (
        <View style={{
          backgroundColor: '#fff',
          borderTopWidth: 1, borderTopColor: '#f0f0f0',
          padding: 16,
        }}>
          <TouchableOpacity
            onPress={() => setModalCarritoVisible(true)}
            style={{
              backgroundColor: ROJO,
              borderRadius: 16, paddingVertical: 14,
              flexDirection: 'row', alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 20,
              shadowColor: ROJO,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3, shadowRadius: 8,
              elevation: 5,
            }}
          >
            <View style={{
              backgroundColor: 'rgba(255,255,255,0.25)',
              borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4,
            }}>
              <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 14 }}>
                {totalItems()}
              </Text>
            </View>
            <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 15 }}>
              Ver mi pedido
            </Text>
            <Ionicons name="cart" size={22} color="#fff" />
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