// app/(mesero)/_layout.tsx

import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/auth.store';
import { useResponsive } from '../../src/hooks/useResponsive';
import { useSocket } from '../../src/hooks/useSocket';
import { useNotificacion } from '../../src/hooks/useNotificacion';
import { useMesasStore } from '../../src/store/mesas.store';

export default function MeseroLayout() {
  const { usuario, logout } = useAuthStore();
  const { isTablet, fontSize } = useResponsive();
  const router = useRouter();
  const { notificar } = useNotificacion();
  const { cambiarEstadoLocal } = useMesasStore();

  // ── WebSocket sala ───────────────────────────────
  useSocket('SALA', {

    // Cocina marcó una comanda como lista → notificar al mesero
    onComandaLista: (data: any) => {
      notificar();
      Alert.alert(
        '✅ Pedido listo para entregar',
        `Mesa ${data.mesaAlias ?? ''} — Ronda ${data.numeroRonda ?? 1}`,
        [
          {
            text: '📋 Ver pedido',
            onPress: () => router.push(`/(mesero)/pedido/${data.pedidoID}` as any),
          },
          { text: 'OK', style: 'cancel' },
        ]
      );
    },

    // Cajero inició el cobro de una mesa o se canceló un pedido
    // → mesa pasa a Sucia, el mesero debe ir a recoger
    onMesaActualizada: (data: any) => {
      if (data.nuevoEstadoMesa === 'Sucia') {
        // El socket.store ya actualizó el store de mesas automáticamente.
        // Aquí solo mostramos la notificación al mesero.
        notificar();
        Alert.alert(
          '🧹 Mesa lista para limpiar',
          `${data.mesaAlias ?? 'Una mesa'} quedó libre — andá a recoger`,
          [{ text: 'OK' }]
        );
      }
    },
  });

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  return (
    <View className="flex-1 bg-neutral">

      {/* ── Header ──────────────────────────────── */}
      <View style={{
        backgroundColor: '#C0392B',
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        {/* Logo y nombre app */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ fontSize: 26 }}>🍽️</Text>
          <View>
            <Text style={{
              color: '#fff', fontWeight: 'bold',
              fontSize: 16, fontStyle: 'italic'
            }}>
              NeoFood
            </Text>
            <Text style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 11, letterSpacing: 1
            }}>
              by Alyneo
            </Text>
          </View>
        </View>

        {/* Usuario y logout */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{
              color: '#fff', fontWeight: '600', fontSize: 13
            }}>
              {usuario?.nombre}
            </Text>
            <Text style={{
              color: 'rgba(255,255,255,0.7)', fontSize: 11
            }}>
              {usuario?.rol}
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleLogout}
            style={{
              backgroundColor: 'rgba(255,255,255,0.2)',
              padding: 8, borderRadius: 10
            }}
          >
            <Ionicons name="log-out-outline" size={20} color="white" />
          </TouchableOpacity>
        </View>
      </View>
      
      {/* ── Contenido ───────────────────────────── */}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="pedido/nuevo" />
        <Stack.Screen name="pedido/[id]" />
        <Stack.Screen name="mis-pedidos" />
      </Stack>
    </View>
  );
}