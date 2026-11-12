// src/components/pedido/ResumenPedido.tsx

import React, { useState } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePedidoStore } from '../../store/pedido.store';
import { useResponsive } from '../../hooks/useResponsive';
import { Button } from '../ui/Button';

interface ResumenPedidoProps {
  onConfirmar: () => void;
  loading:     boolean;
  esRonda?:    boolean;
}

const ROJO = '#C0392B';

export function ResumenPedido({
  onConfirmar,
  loading,
  esRonda = false,
}: ResumenPedidoProps) {
  const { fontSize, spacing, iconSize, touch, s } = useResponsive();
  const insets = useSafeAreaInsets();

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

  // Las clases de NativeWind (w-7 h-7 = 28px) son fijas y no
  // escalan. Los controles táctiles van con tokens.
  const hitAdyacente = { top: 12, bottom: 12, left: 4, right: 4 };
  const ladoControl = s(32);

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>

      {/* ── Header del resumen ───────────────── */}
      <View style={{
        backgroundColor: ROJO,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
      }}>
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <View>
            <Text style={{
              color: '#fff', fontWeight: 'bold', fontSize: fontSize.base,
            }} allowFontScaling={false}>
              {esRonda ? '➕ Nueva ronda' : '🛒 Pedido'}
            </Text>
            {mesaSeleccionada && (
              <Text style={{
                color: 'rgba(255,255,255,0.75)', fontSize: fontSize.xs,
              }} allowFontScaling={false}>
                {mesaSeleccionada.alias} • {mesaSeleccionada.zonaNombre}
              </Text>
            )}
          </View>
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.2)',
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs,
            borderRadius: s(12),
          }}>
            <Text style={{
              color: '#fff', fontWeight: 'bold', fontSize: fontSize.sm,
            }} allowFontScaling={false}>
              {totalItems()} ítems
            </Text>
          </View>
        </View>
      </View>

      {/* ── Lista de ítems ───────────────────── */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.sm }}
      >
        {!hayItems ? (
          <View style={{ paddingVertical: s(48), alignItems: 'center' }}>
            <Text style={{ fontSize: s(48) }}>🛒</Text>
            <Text style={{
              color: '#9CA3AF', marginTop: spacing.sm,
              textAlign: 'center', fontSize: fontSize.sm,
            }} allowFontScaling={false}>
              Selecciona artículos{'\n'}de la carta
            </Text>
          </View>
        ) : (
          items.map(item => {
            const esUltimo = item.cantidad <= 1;

            return (
              <View key={item.articuloID} style={{
                backgroundColor: '#F5F5F5',
                borderRadius: s(12),
                padding: spacing.sm,
                marginBottom: spacing.sm,
              }}>
                {/* Fila principal */}
                <View style={{
                  flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
                }}>
                  {/* Controles cantidad. En cantidad 1 el "−" se
                      vuelve eliminar: un control menos y sin
                      riesgo de borrar queriendo sumar. */}
                  <View style={{
                    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
                  }}>
                    <TouchableOpacity
                      onPress={() =>
                        esUltimo
                          ? quitarItem(item.articuloID)
                          : decrementar(item.articuloID)
                      }
                      hitSlop={hitAdyacente}
                      style={{
                        width: ladoControl, height: ladoControl,
                        borderRadius: s(8),
                        backgroundColor: esUltimo ? '#E5E7EB' : '#fff',
                        borderWidth: 1, borderColor: '#e0e0e0',
                        alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      <Ionicons
                        name={esUltimo ? 'trash-outline' : 'remove'}
                        size={iconSize.sm}
                        color={esUltimo ? '#922B21' : '#1C2833'}
                      />
                    </TouchableOpacity>

                    <Text style={{
                      color: '#1C2833', fontWeight: 'bold',
                      minWidth: s(22), textAlign: 'center',
                      fontSize: fontSize.sm,
                    }} allowFontScaling={false}>
                      {item.cantidad}
                    </Text>

                    <TouchableOpacity
                      onPress={() => incrementar(item.articuloID)}
                      hitSlop={hitAdyacente}
                      style={{
                        width: ladoControl, height: ladoControl,
                        borderRadius: s(8),
                        backgroundColor: ROJO,
                        alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="add" size={iconSize.sm} color="white" />
                    </TouchableOpacity>
                  </View>

                  {/* Nombre */}
                  <Text style={{
                    flex: 1, color: '#1C2833', fontWeight: '600',
                    fontSize: fontSize.sm,
                  }} numberOfLines={1} allowFontScaling={false}>
                    {item.nombre}
                  </Text>

                  {/* Precio */}
                  <Text style={{
                    color: ROJO, fontWeight: 'bold', fontSize: fontSize.sm,
                  }} allowFontScaling={false}>
                    ${(item.precioVenta * item.cantidad).toLocaleString()}
                  </Text>
                </View>

                {/* Nota especial */}
                {itemEditandoNota === item.articuloID ? (
                  <TextInput
                    style={{
                      backgroundColor: '#fff',
                      borderWidth: 1, borderColor: '#e0e0e0',
                      borderRadius: s(8),
                      paddingHorizontal: spacing.sm,
                      height: touch.min,
                      marginTop: spacing.sm,
                      color: '#1C2833',
                      fontSize: fontSize.sm,
                    }}
                    placeholder="Ej: sin cebolla, término medio..."
                    placeholderTextColor="#9CA3AF"
                    value={item.notasEspeciales ?? ''}
                    onChangeText={(t) => actualizarNota(item.articuloID, t)}
                    onBlur={() => setItemEditandoNota(null)}
                    autoFocus
                    maxLength={100}
                    allowFontScaling={false}
                  />
                ) : (
                  <TouchableOpacity
                    onPress={() => setItemEditandoNota(item.articuloID)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={{
                      flexDirection: 'row', alignItems: 'center',
                      gap: spacing.xs, marginTop: spacing.xs,
                      minHeight: s(28),
                    }}
                  >
                    <Ionicons
                      name={item.notasEspeciales ? 'chatbubble' : 'chatbubble-outline'}
                      size={iconSize.sm}
                      color="#9CA3AF"
                    />
                    <Text style={{
                      color: item.notasEspeciales ? '#B7950B' : '#9CA3AF',
                      fontSize: fontSize.sm,
                    }} numberOfLines={1} allowFontScaling={false}>
                      {item.notasEspeciales || 'Agregar nota...'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}

        {/* Nota general del pedido — solo al abrirlo: no hay forma de
            actualizarla después, así que en una ronda nueva ofrecerla
            sería un campo que se ve pero cuyo texto se pierde. */}
        {hayItems && !esRonda && (
          <View style={{ marginTop: spacing.sm, marginBottom: spacing.md }}>
            <Text style={{
              color: '#6B7280', fontWeight: '600',
              marginBottom: spacing.xs, fontSize: fontSize.xs,
            }} allowFontScaling={false}>
              Nota general para cocina
            </Text>
            <TextInput
              style={{
                backgroundColor: '#F5F5F5',
                borderWidth: 1, borderColor: '#e0e0e0',
                borderRadius: s(12),
                paddingHorizontal: spacing.sm,
                paddingVertical: spacing.sm,
                minHeight: touch.comodo,
                color: '#1C2833',
                fontSize: fontSize.sm,
                textAlignVertical: 'top',
              }}
              placeholder="Ej: cliente alérgico a mariscos..."
              placeholderTextColor="#9CA3AF"
              value={notasGenerales}
              onChangeText={setNotasGenerales}
              multiline
              maxLength={200}
              allowFontScaling={false}
            />
          </View>
        )}
      </ScrollView>

      {/* ── Totales + botón confirmar ────────── */}
      {hayItems && (
        <View style={{
          borderTopWidth: 1, borderTopColor: '#f0f0f0',
          backgroundColor: '#fff',
          paddingHorizontal: spacing.md,
          paddingTop: spacing.md,
          paddingBottom: spacing.md + insets.bottom,
        }}>
          <View style={{
            flexDirection: 'row', justifyContent: 'space-between',
            marginBottom: spacing.xs,
          }}>
            <Text style={{ color: '#9CA3AF', fontSize: fontSize.sm }} allowFontScaling={false}>
              Subtotal
            </Text>
            <Text style={{ color: '#1C2833', fontSize: fontSize.sm }} allowFontScaling={false}>
              ${subtotal().toLocaleString()}
            </Text>
          </View>

          <View style={{
            flexDirection: 'row', justifyContent: 'space-between',
            marginBottom: spacing.sm,
          }}>
            <Text style={{ color: '#9CA3AF', fontSize: fontSize.sm }} allowFontScaling={false}>
              IVA (19%)
            </Text>
            <Text style={{ color: '#1C2833', fontSize: fontSize.sm }} allowFontScaling={false}>
              ${(totalCuenta() - subtotal()).toLocaleString()}
            </Text>
          </View>

          <View style={{
            flexDirection: 'row', justifyContent: 'space-between',
            marginBottom: spacing.md, paddingTop: spacing.sm,
            borderTopWidth: 1, borderTopColor: '#f0f0f0',
          }}>
            <Text style={{
              color: '#1C2833', fontWeight: 'bold', fontSize: fontSize.lg,
            }} allowFontScaling={false}>
              Total
            </Text>
            <Text style={{
              color: ROJO, fontWeight: 'bold', fontSize: fontSize.lg,
            }} allowFontScaling={false}>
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