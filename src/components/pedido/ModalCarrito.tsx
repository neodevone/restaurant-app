// src/components/pedido/ModalCarrito.tsx

import React, { useState } from 'react';
import {
  Modal, View, Text, TouchableOpacity,
  ScrollView, Pressable, TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePedidoStore } from '../../store/pedido.store';
import { useResponsive } from '../../hooks/useResponsive';

interface ModalCarritoProps {
  visible:     boolean;
  onCerrar:    () => void;
  onConfirmar: () => void;
  loading:     boolean;
  esRonda:     boolean;
}

const ROJO = '#C0392B';

// Botones vecinos: hitSlop amplio arriba/abajo, estrecho a los
// lados para que las áreas de "−" y "+" no se solapen.
const HIT_VECINO = { top: 16, bottom: 16, left: 6, right: 6 };

// ============================================================
//  IMPORTANTE
//  El contenido va en un componente APARTE porque
//  useSafeAreaInsets() tiene que ejecutarse DENTRO del
//  SafeAreaProvider, no en el mismo componente que lo renderiza.
//
//  Un Modal de React Native monta su contenido en una ventana
//  nativa separada, fuera del árbol donde vive el provider de la
//  app. Por eso los insets daban 0 y el botón seguía quedando
//  debajo de la barra de navegación de Android.
// ============================================================
export function ModalCarrito(props: ModalCarritoProps) {
  return (
    <Modal
      visible={props.visible}
      transparent
      animationType="slide"
      onRequestClose={props.onCerrar}
      statusBarTranslucent
    >
      <SafeAreaProvider>
        <ContenidoCarrito {...props} />
      </SafeAreaProvider>
    </Modal>
  );
}

function ContenidoCarrito({
  onCerrar, onConfirmar, loading, esRonda,
}: ModalCarritoProps) {
  const { fontSize, spacing, iconSize, touch, s } = useResponsive();
  const insets = useSafeAreaInsets();

  const {
    items, incrementar, decrementar,
    quitarItem, totalItems, subtotal,
    actualizarNota, notasGenerales, setNotasGenerales,
  } = usePedidoStore();

  const [itemEditandoNota, setItemEditandoNota] = useState<number | null>(null);

  // Piso mínimo: si el ROM reporta 0 pero la barra está visible,
  // igual queda aire suficiente bajo el botón.
  const espacioInferior = Math.max(insets.bottom, s(16)) + spacing.md;

  return (
    // "padding" (en las dos plataformas, no solo iOS) le agrega un
    // relleno abajo a ESTE contenedor cuando aparece el teclado, sin
    // reposicionar ni recalcular nada — así la hoja de abajo, con su
    // "82%" fijo, se acorta desde arriba y sigue pegada al fondo. El
    // modo "height" (el que usaba antes en Android) sí cambia el alto
    // y la posición, y eso fue lo que hacía que la hoja "flotara" o
    // directamente desapareciera al tocar un campo.
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }}
      behavior="padding"
    >
      <Pressable style={{ flex: 1 }} onPress={onCerrar} />

      <View style={{
        backgroundColor: '#fff',
        borderTopLeftRadius: s(24),
        borderTopRightRadius: s(24),
        height: '82%',
      }}>
        {/* Handle */}
        <View style={{
          alignItems: 'center',
          paddingTop: spacing.sm, paddingBottom: spacing.xs,
        }}>
          <View style={{
            width: s(40), height: s(4),
            borderRadius: s(2), backgroundColor: '#e0e0e0',
          }} />
        </View>

        {/* Header */}
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm,
          borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
        }}>
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
          }}>
            <Ionicons name="cart" size={iconSize.lg} color={ROJO} />
            <Text style={{
              fontSize: fontSize.lg, fontWeight: 'bold', color: '#1a1a1a',
            }} allowFontScaling={false}>
              Mi pedido
            </Text>
            <View style={{
              backgroundColor: ROJO, borderRadius: s(12),
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xs / 2,
            }}>
              <Text style={{
                color: '#fff', fontSize: fontSize.sm, fontWeight: 'bold',
              }} allowFontScaling={false}>
                {totalItems()}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={onCerrar} hitSlop={16}>
            <Ionicons name="close" size={iconSize.lg} color="#888" />
          </TouchableOpacity>
        </View>

        {/* Lista scrollable */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            padding: spacing.md,
            paddingBottom: spacing.lg,
          }}
          showsVerticalScrollIndicator={false}
        >
          {items.map(item => {
            const esUltimo = item.cantidad <= 1;

            return (
              <View key={item.articuloID} style={{
                backgroundColor: '#fafafa',
                borderRadius: s(14),
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                marginBottom: spacing.sm,
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1, marginRight: spacing.sm }}>
                    {/* Texto más grande: es la información que el
                        mesero verifica antes de mandar a caja. */}
                    <Text style={{
                      fontSize: fontSize.md, fontWeight: '600', color: '#1a1a1a',
                    }} numberOfLines={2} allowFontScaling={false}>
                      {item.nombre}
                    </Text>
                    <Text style={{
                      fontSize: fontSize.sm, fontWeight: '600',
                      color: ROJO, marginTop: spacing.xs / 2,
                    }} allowFontScaling={false}>
                      ${(item.precioVenta * item.cantidad).toLocaleString()}
                    </Text>
                  </View>

                  <View style={{
                    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
                  }}>
                    {/* En cantidad 1 el "−" se vuelve eliminar.
                        Un control menos y sin riesgo de borrar
                        queriendo sumar. */}
                    <TouchableOpacity
                      onPress={() =>
                        esUltimo
                          ? quitarItem(item.articuloID)
                          : decrementar(item.articuloID)
                      }
                      hitSlop={HIT_VECINO}
                      style={{
                        width: s(32), height: s(32), borderRadius: s(9),
                        backgroundColor: esUltimo ? '#6B7280' : ROJO,
                        alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      <Ionicons
                        name={esUltimo ? 'trash-outline' : 'remove'}
                        size={iconSize.sm}
                        color="#fff"
                      />
                    </TouchableOpacity>

                    <Text style={{
                      fontSize: fontSize.md, fontWeight: 'bold',
                      color: '#1a1a1a', minWidth: s(22), textAlign: 'center',
                    }} allowFontScaling={false}>
                      {item.cantidad}
                    </Text>

                    <TouchableOpacity
                      onPress={() => incrementar(item.articuloID)}
                      hitSlop={HIT_VECINO}
                      style={{
                        width: s(32), height: s(32), borderRadius: s(9),
                        backgroundColor: ROJO,
                        alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="add" size={iconSize.sm} color="#fff" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Nota especial — "sin cebolla", "término medio"... */}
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
                      minHeight: s(24),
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
          })}

          {/* Nota general del pedido — solo al abrirlo: no hay forma de
              actualizarla después, así que en una ronda nueva ofrecerla
              sería un campo que se ve pero cuyo texto se pierde. */}
          {!esRonda && (
            <View style={{ marginTop: spacing.xs }}>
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

        {/* ── Pie: total + botón ─────────────── */}
        <View style={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: espacioInferior,
          borderTopWidth: 1, borderTopColor: '#f0f0f0',
          backgroundColor: '#fff',
        }}>
          {/* Total con su propio aire. Antes el gap era mínimo y
              el valor quedaba pegado al botón. */}
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginBottom: spacing.lg,
          }}>
            <Text style={{
              fontSize: fontSize.base, color: '#888',
            }} allowFontScaling={false}>
              Total estimado
            </Text>
            <Text style={{
              fontSize: fontSize.xl, fontWeight: 'bold', color: '#1a1a1a',
            }} allowFontScaling={false}>
              ${subtotal().toLocaleString()}
            </Text>
          </View>

          <TouchableOpacity
            onPress={onConfirmar}
            disabled={loading}
            style={{
              backgroundColor: ROJO,
              borderRadius: s(16),
              height: touch.grande,
              alignItems: 'center', flexDirection: 'row',
              justifyContent: 'center', gap: spacing.sm,
              elevation: 4,
              opacity: loading ? 0.7 : 1,
            }}
          >
            <Ionicons name="send" size={iconSize.md} color="#fff" />
            <Text style={{
              color: '#fff', fontSize: fontSize.md, fontWeight: 'bold',
            }} allowFontScaling={false}>
              {esRonda ? `Enviar ronda (${totalItems()} ítems)` : 'Enviar pedido a caja'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}