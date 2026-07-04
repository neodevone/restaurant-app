// src/components/pedido/ResumenPedido.tsx

import React, { useState } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePedidoStore } from '../../store/pedido.store';
import { useResponsive } from '../../hooks/useResponsive';
import { Button } from '../ui/Button';

interface ResumenPedidoProps {
  onConfirmar: () => void;
  loading:     boolean;
  esRonda?:    boolean; // true = es una ronda adicional
}

export function ResumenPedido({
  onConfirmar,
  loading,
  esRonda = false,
}: ResumenPedidoProps) {
  const { fontSize } = useResponsive();
  const {
    items,
    mesaSeleccionada,
    subtotal,
    totalCuenta,
    totalItems,
    decrementar,
    incrementar,
    quitarItem,
    actualizarNota,
    notasGenerales,
    setNotasGenerales,
  } = usePedidoStore();

  const [itemEditandoNota, setItemEditandoNota] = useState<string | null>(null);

  const hayItems = items.length > 0;

  return (
    <View className="flex-1 bg-white">

      {/* ── Header del resumen ───────────────── */}
      <View className="bg-primary px-4 py-3">
        <View className="flex-row items-center justify-between">
          <View>
            <Text
              className="text-white font-bold"
              style={{ fontSize: fontSize.base }}
            >
              {esRonda ? '➕ Nueva ronda' : '🛒 Pedido'}
            </Text>
            {mesaSeleccionada && (
              <Text
                className="text-blue-200"
                style={{ fontSize: fontSize.xs }}
              >
                {mesaSeleccionada.alias} • {mesaSeleccionada.zonaNombre}
              </Text>
            )}
          </View>
          <View className="bg-white/20 px-3 py-1 rounded-xl">
            <Text
              className="text-white font-bold"
              style={{ fontSize: fontSize.sm }}
            >
              {totalItems()} ítems
            </Text>
          </View>
        </View>
      </View>

      {/* ── Lista de ítems ───────────────────── */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 12 }}
      >
        {!hayItems ? (
          <View className="py-12 items-center">
            <Text style={{ fontSize: 48 }}>🛒</Text>
            <Text
              className="text-gray-400 mt-3 text-center"
              style={{ fontSize: fontSize.sm }}
            >
              Selecciona artículos{'\n'}de la carta
            </Text>
          </View>
        ) : (
          items.map(item => (
            <View
              key={item.articuloID}
              className="bg-neutral rounded-xl p-3 mb-2"
            >
              {/* Fila principal */}
              <View className="flex-row items-center gap-2">

                {/* Controles cantidad */}
                <View className="flex-row items-center gap-1">
                  <TouchableOpacity
                    onPress={() => decrementar(item.articuloID)}
                    className="w-7 h-7 bg-white border border-gray-200
                               rounded-lg items-center justify-center"
                  >
                    <Ionicons name="remove" size={14} color="#1C2833" />
                  </TouchableOpacity>

                  <Text
                    className="text-dark font-bold w-6 text-center"
                    style={{ fontSize: fontSize.sm }}
                  >
                    {item.cantidad}
                  </Text>

                  <TouchableOpacity
                    onPress={() => incrementar(item.articuloID)}
                    className="w-7 h-7 bg-primary rounded-lg
                               items-center justify-center"
                  >
                    <Ionicons name="add" size={14} color="white" />
                  </TouchableOpacity>
                </View>

                {/* Nombre */}
                <Text
                  className="flex-1 text-dark font-semibold"
                  style={{ fontSize: fontSize.sm }}
                  numberOfLines={1}
                >
                  {item.nombre}
                </Text>

                {/* Precio */}
                <Text
                  className="text-primary font-bold"
                  style={{ fontSize: fontSize.sm }}
                >
                  ${(item.precioVenta * item.cantidad).toLocaleString()}
                </Text>

                {/* Eliminar */}
                <TouchableOpacity
                  onPress={() => quitarItem(item.articuloID)}
                  className="ml-1"
                >
                  <Ionicons name="trash-outline" size={16} color="#922B21" />
                </TouchableOpacity>
              </View>

              {/* Nota especial */}
              {itemEditandoNota === item.articuloID ? (
                <TextInput
                  className="bg-white border border-gray-200 rounded-lg
                             px-3 py-2 mt-2 text-dark"
                  style={{ fontSize: fontSize.xs }}
                  placeholder="Ej: sin cebolla, término medio..."
                  value={item.notasEspeciales ?? ''}
                  onChangeText={(t) => actualizarNota(item.articuloID, t)}
                  onBlur={() => setItemEditandoNota(null)}
                  autoFocus
                  maxLength={100}
                />
              ) : (
                <TouchableOpacity
                  onPress={() => setItemEditandoNota(item.articuloID)}
                  className="flex-row items-center gap-1 mt-1.5"
                >
                  <Ionicons
                    name={item.notasEspeciales
                      ? 'chatbubble'
                      : 'chatbubble-outline'
                    }
                    size={12}
                    color="#9CA3AF"
                  />
                  <Text
                    className={item.notasEspeciales
                      ? 'text-secondary'
                      : 'text-gray-400'
                    }
                    style={{ fontSize: fontSize.xs }}
                    numberOfLines={1}
                  >
                    {item.notasEspeciales
                      ? item.notasEspeciales
                      : 'Agregar nota...'
                    }
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}

        {/* Nota general del pedido */}
        {hayItems && (
          <View className="mt-2 mb-4">
            <Text
              className="text-gray-500 font-semibold mb-1"
              style={{ fontSize: fontSize.xs }}
            >
              Nota general para cocina
            </Text>
            <TextInput
              className="bg-neutral border border-gray-200 rounded-xl
                         px-3 py-2 text-dark"
              style={{ fontSize: fontSize.xs }}
              placeholder="Ej: cliente alérgico a mariscos..."
              value={notasGenerales}
              onChangeText={setNotasGenerales}
              multiline
              numberOfLines={2}
              maxLength={200}
            />
          </View>
        )}
      </ScrollView>

      {/* ── Totales + botón confirmar ────────── */}
      {hayItems && (
        <View className="border-t border-gray-100 p-4 bg-white">

          {/* Subtotal */}
          <View className="flex-row justify-between mb-1">
            <Text
              className="text-gray-400"
              style={{ fontSize: fontSize.sm }}
            >
              Subtotal
            </Text>
            <Text
              className="text-dark"
              style={{ fontSize: fontSize.sm }}
            >
              ${subtotal().toLocaleString()}
            </Text>
          </View>

          {/* IVA */}
          <View className="flex-row justify-between mb-3">
            <Text
              className="text-gray-400"
              style={{ fontSize: fontSize.sm }}
            >
              IVA (19%)
            </Text>
            <Text
              className="text-dark"
              style={{ fontSize: fontSize.sm }}
            >
              ${(totalCuenta() - subtotal()).toLocaleString()}
            </Text>
          </View>

          {/* Total */}
          <View className="flex-row justify-between mb-4
                           pt-3 border-t border-gray-100">
            <Text
              className="text-dark font-bold"
              style={{ fontSize: fontSize.lg }}
            >
              Total
            </Text>
            <Text
              className="text-primary font-bold"
              style={{ fontSize: fontSize.lg }}
            >
              ${totalCuenta().toLocaleString()}
            </Text>
          </View>

          <Button
            label={esRonda
              ? `Enviar ronda a cocina (${totalItems()} ítems)`
              : `Enviar pedido a cocina`
            }
            variant="success"
            size="lg"
            fullWidth
            loading={loading}
            onPress={onConfirmar}
          />
        </View>
      )}
    </View>
  );
}