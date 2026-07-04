// src/components/pedido/ArticuloCard.tsx

import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Articulo } from '../../types';
import { useResponsive } from '../../hooks/useResponsive';
import { usePedidoStore } from '../../store/pedido.store';

interface ArticuloCardProps {
  articulo: Articulo;
}

const ROJO = '#C0392B';

export function ArticuloCard({ articulo }: ArticuloCardProps) {
  const { isTablet, fontSize } = useResponsive();
  const { agregarItem, incrementar, decrementar, quitarItem, itemCount } = usePedidoStore();

  const cantidad  = itemCount(articulo.articuloID);
  const enCarrito = cantidad > 0;
  const agotado   = articulo.estado === 'Agotado';

  function handleAgregar() {
    if (agotado) return;
    agregarItem({
      articuloID:  articulo.articuloID,
      nombre:      articulo.nombre,
      precioVenta: articulo.precioVenta,
    });
  }

  return (
    <View style={{
      backgroundColor: '#fff',
      borderRadius: 16,
      overflow: 'hidden',
      borderWidth: 2,
      borderColor: enCarrito ? ROJO : 'transparent',
      opacity: agotado ? 0.5 : 1,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 4,
      elevation: 2,
    }}>

      {/* ── Imagen ─────────────────────────── */}
      <View style={{
        height: 110,
        backgroundColor: '#f5f5f5',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}>
        {articulo.imagenURL ? (
          <Image
            source={{ uri: articulo.imagenURL }}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
          />
        ) : (
          <Text style={{ fontSize: isTablet ? 44 : 36 }}>🍽️</Text>
        )}

        {/* Badge agotado */}
        {agotado && (
          <View style={{
            position: 'absolute', top: 6, right: 6,
            backgroundColor: '#E74C3C',
            paddingHorizontal: 8, paddingVertical: 3,
            borderRadius: 8,
          }}>
            <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>
              Agotado
            </Text>
          </View>
        )}

        {/* Botón X — quitar todo cuando está en carrito */}
        {enCarrito && (
          <TouchableOpacity
            onPress={() => quitarItem(articulo.articuloID)}
            style={{
              position: 'absolute', top: 6, left: 6,
              backgroundColor: 'rgba(192,57,43,0.85)',
              width: 26, height: 26, borderRadius: 13,
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Ionicons name="close" size={14} color="#fff" />
          </TouchableOpacity>
        )}

        {/* Badge cantidad cuando está en carrito */}
        {enCarrito && (
          <View style={{
            position: 'absolute', top: 6, right: 6,
            backgroundColor: ROJO,
            width: 26, height: 26, borderRadius: 13,
            alignItems: 'center', justifyContent: 'center',
          }}>
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>
              {cantidad}
            </Text>
          </View>
        )}
      </View>

      {/* ── Info ───────────────────────────── */}
      <View style={{ padding: 10 }}>
        <Text
          style={{ fontSize: fontSize.sm, fontWeight: 'bold', color: '#1a1a1a' }}
          numberOfLines={2}
        >
          {articulo.nombre}
        </Text>

        {/* Precio + controles */}
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          justifyContent: 'space-between', marginTop: 8,
        }}>
          <Text style={{
            fontSize: fontSize.base, fontWeight: 'bold', color: ROJO
          }}>
            ${articulo.precioVenta.toLocaleString()}
          </Text>

          {enCarrito ? (
            <View style={{
              flexDirection: 'row', alignItems: 'center', gap: 6,
              backgroundColor: 'rgba(192,57,43,0.08)',
              borderRadius: 10, paddingHorizontal: 6, paddingVertical: 4,
            }}>
              <TouchableOpacity
                onPress={() => decrementar(articulo.articuloID)}
                style={{
                  width: 26, height: 26, borderRadius: 8,
                  backgroundColor: ROJO,
                  alignItems: 'center', justifyContent: 'center',
                }}
              >
                <Ionicons name="remove" size={14} color="white" />
              </TouchableOpacity>

              <Text style={{
                fontSize: fontSize.base, fontWeight: 'bold',
                color: ROJO, minWidth: 18, textAlign: 'center',
              }}>
                {cantidad}
              </Text>

              <TouchableOpacity
                onPress={() => incrementar(articulo.articuloID)}
                style={{
                  width: 26, height: 26, borderRadius: 8,
                  backgroundColor: ROJO,
                  alignItems: 'center', justifyContent: 'center',
                }}
              >
                <Ionicons name="add" size={14} color="white" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              onPress={handleAgregar}
              disabled={agotado}
              style={{
                backgroundColor: ROJO,
                width: 34, height: 34, borderRadius: 10,
                alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Ionicons name="add" size={20} color="white" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}