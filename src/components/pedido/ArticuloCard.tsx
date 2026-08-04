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

// ============================================================
//  Principio de este archivo:
//  Los TAMAÑOS VISUALES son los originales, sin escalar. Lo que
//  crece es el ÁREA DE TOQUE, vía hitSlop, que es invisible.
//
//  hitSlop uniforme  -> para botones aislados.
//  hitSlop direccional -> para botones vecinos. Si dos botones
//  separados por 16px llevan hitSlop 16 uniforme, sus áreas se
//  solapan y Android elige cualquiera. Por eso los laterales van
//  siempre por debajo de la mitad del gap.
// ============================================================

const HIT_AISLADO = 14;
const HIT_VECINO  = { top: 16, bottom: 16, left: 6, right: 6 };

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
      // shadow* no hace nada en Android y se evalúa por tarjeta.
      elevation: 2,
    }}>

      {/* ── Imagen ─────────────────────────── */}
      <View style={{
        height: 110,
        backgroundColor: '#f5f5f5',
        alignItems: 'center',
        justifyContent: 'center',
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
            <Text
              allowFontScaling={false}
              style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}
            >
              Agotado
            </Text>
          </View>
        )}

        {/* Botón X — quitar todo.
            Aislado en la esquina: hitSlop uniforme sin riesgo. */}
        {enCarrito && (
          <TouchableOpacity
            onPress={() => quitarItem(articulo.articuloID)}
            hitSlop={HIT_AISLADO}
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

        {/* Badge cantidad */}
        {enCarrito && (
          <View style={{
            position: 'absolute', top: 6, right: 6,
            backgroundColor: ROJO,
            minWidth: 26, height: 26, borderRadius: 13,
            paddingHorizontal: 4,
            alignItems: 'center', justifyContent: 'center',
          }}>
            <Text
              allowFontScaling={false}
              style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}
            >
              {cantidad}
            </Text>
          </View>
        )}
      </View>

      {/* ── Info ───────────────────────────── */}
      <View style={{ padding: 10 }}>
        <Text
          allowFontScaling={false}
          style={{ fontSize: fontSize.sm, fontWeight: 'bold', color: '#1a1a1a' }}
          numberOfLines={2}
        >
          {articulo.nombre}
        </Text>

        {/* Fila: precio + botón agregar */}
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          justifyContent: 'space-between', marginTop: 8,
        }}>
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={{
              flexShrink: 1,
              fontSize: fontSize.base, fontWeight: 'bold', color: ROJO,
            }}
          >
            ${articulo.precioVenta.toLocaleString()}
          </Text>

          {!enCarrito && (
            <TouchableOpacity
              onPress={handleAgregar}
              disabled={agotado}
              hitSlop={HIT_AISLADO}
              style={{
                backgroundColor: ROJO,
                width: 34, height: 34, borderRadius: 10,
                alignItems: 'center', justifyContent: 'center',
                marginLeft: 8,
              }}
            >
              <Ionicons name="add" size={20} color="white" />
            </TouchableOpacity>
          )}
        </View>

        {/* Controles en su PROPIA fila cuando está en el carrito.
            Antes compartían fila con el precio y en una tarjeta de
            ~180px el "+" se salía del borde y no se veía. */}
        {enCarrito && (
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            justifyContent: 'center', gap: 18,
            backgroundColor: 'rgba(192,57,43,0.08)',
            borderRadius: 10,
            paddingVertical: 5,
            marginTop: 8,
          }}>
            <TouchableOpacity
              onPress={() => decrementar(articulo.articuloID)}
              hitSlop={HIT_VECINO}
              style={{
                width: 26, height: 26, borderRadius: 8,
                backgroundColor: ROJO,
                alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Ionicons name="remove" size={14} color="white" />
            </TouchableOpacity>

            <Text
              allowFontScaling={false}
              style={{
                fontSize: fontSize.base, fontWeight: 'bold',
                color: ROJO, minWidth: 18, textAlign: 'center',
              }}
            >
              {cantidad}
            </Text>

            <TouchableOpacity
              onPress={() => incrementar(articulo.articuloID)}
              hitSlop={HIT_VECINO}
              style={{
                width: 26, height: 26, borderRadius: 8,
                backgroundColor: ROJO,
                alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Ionicons name="add" size={14} color="white" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}