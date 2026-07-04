// src/components/pedido/ModalCarrito.tsx

import React from 'react';
import {
  Modal, View, Text, TouchableOpacity,
  ScrollView, Pressable,
} from 'react-native';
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

export function ModalCarrito({
  visible, onCerrar, onConfirmar, loading, esRonda
}: ModalCarritoProps) {
  const { fontSize } = useResponsive();
  const {
    items, incrementar, decrementar,
    quitarItem, totalItems, subtotal,
  } = usePedidoStore();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onCerrar}
      statusBarTranslucent
    >
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }}>
        {/* Fondo oscuro — toca para cerrar */}
        <Pressable style={{ flex: 1 }} onPress={onCerrar} />

        {/* Panel pegado al fondo */}
        <View style={{
          backgroundColor: '#fff',
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          height: '80%',
        }}>
          {/* Handle */}
          <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 4 }}>
            <View style={{
              width: 40, height: 4,
              borderRadius: 2, backgroundColor: '#e0e0e0',
            }} />
          </View>

          {/* Header */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 20, paddingVertical: 12,
            borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="cart" size={22} color={ROJO} />
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#1a1a1a' }}>
                Mi pedido
              </Text>
              <View style={{
                backgroundColor: ROJO, borderRadius: 12,
                paddingHorizontal: 8, paddingVertical: 2,
              }}>
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>
                  {totalItems()}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onCerrar}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          {/* Lista scrollable */}
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 16 }}
            showsVerticalScrollIndicator={false}
            bounces={true}
          >
            {items.map(item => (
              <View key={item.articuloID} style={{
                flexDirection: 'row', alignItems: 'center',
                backgroundColor: '#fafafa',
                borderRadius: 14, padding: 12,
                marginBottom: 10,
              }}>
                <View style={{ flex: 1, marginRight: 10 }}>
                  <Text style={{
                    fontSize: fontSize.sm, fontWeight: '600', color: '#1a1a1a',
                  }} numberOfLines={1}>
                    {item.nombre}
                  </Text>
                  <Text style={{ fontSize: fontSize.xs, color: ROJO, marginTop: 2 }}>
                    ${(item.precioVenta * item.cantidad).toLocaleString()}
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 8 }}>
                  <TouchableOpacity
                    onPress={() => decrementar(item.articuloID)}
                    style={{
                      width: 30, height: 30, borderRadius: 8,
                      backgroundColor: ROJO,
                      alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="remove" size={16} color="#fff" />
                  </TouchableOpacity>

                  <Text style={{
                    fontSize: fontSize.base, fontWeight: 'bold',
                    color: '#1a1a1a', minWidth: 22, textAlign: 'center',
                  }}>
                    {item.cantidad}
                  </Text>

                  <TouchableOpacity
                    onPress={() => incrementar(item.articuloID)}
                    style={{
                      width: 30, height: 30, borderRadius: 8,
                      backgroundColor: ROJO,
                      alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="add" size={16} color="#fff" />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={() => quitarItem(item.articuloID)}
                  style={{
                    width: 30, height: 30, borderRadius: 8,
                    backgroundColor: '#f0f0f0',
                    alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <Ionicons name="trash-outline" size={15} color="#888" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>

          {/* Total + botón fijo abajo */}
          <View style={{
            paddingHorizontal: 20, paddingTop: 12,
            paddingBottom: 34, borderTopWidth: 1,
            borderTopColor: '#f0f0f0', gap: 12,
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 15, color: '#888' }}>Total estimado</Text>
              <Text style={{ fontSize: 22, fontWeight: 'bold', color: '#1a1a1a' }}>
                ${subtotal().toLocaleString()}
              </Text>
            </View>

            <TouchableOpacity
              onPress={onConfirmar}
              disabled={loading}
              style={{
                backgroundColor: ROJO,
                borderRadius: 16, paddingVertical: 16,
                alignItems: 'center', flexDirection: 'row',
                justifyContent: 'center', gap: 8,
                shadowColor: ROJO,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3, shadowRadius: 8,
                elevation: 5,
                opacity: loading ? 0.7 : 1,
              }}
            >
              <Ionicons name="send" size={18} color="#fff" />
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: 'bold' }}>
                {esRonda ? `Enviar ronda (${totalItems()} ítems)` : 'Enviar pedido a caja'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}