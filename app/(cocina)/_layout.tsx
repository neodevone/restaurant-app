// app/(cocina)/_layout.tsx

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/auth.store';
import { useSocketStore } from '../../src/store/socket.store';
import { useResponsive } from '../../src/hooks/useResponsive';

export default function CocinaLayout() {
  const { usuario, logout } = useAuthStore();
  const { conectado }       = useSocketStore();
  const { isTablet, fontSize } = useResponsive();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  return (
    <View className="flex-1 bg-dark">

      {/* ── Header oscuro para cocina ────────── */}
      <View className="bg-dark flex-row items-center
                       justify-between px-6 py-3 border-b border-gray-700">

        {/* Logo */}
        <View className="flex-row items-center gap-3">
          <Text style={{ fontSize: isTablet ? 28 : 22 }}>👨‍🍳</Text>
          <View>
            <Text className="text-white font-bold"
              style={{ fontSize: fontSize.lg }}
            >
              Cocina KDS
            </Text>
            <Text className="text-gray-400"
              style={{ fontSize: fontSize.xs }}
            >
              Kitchen Display System
            </Text>
          </View>
        </View>

        {/* Estado conexión + usuario */}
        <View className="flex-row items-center gap-4">

          {/* Indicador WebSocket */}
          <View className="flex-row items-center gap-1.5">
            <View className={`w-2.5 h-2.5 rounded-full ${
              conectado ? 'bg-success' : 'bg-danger'
            }`} />
            <Text className="text-gray-400"
              style={{ fontSize: fontSize.xs }}
            >
              {conectado ? 'Conectado' : 'Sin conexión'}
            </Text>
          </View>

          <Text className="text-gray-300"
            style={{ fontSize: fontSize.sm }}
          >
            {usuario?.nombre}
          </Text>

          <TouchableOpacity
            onPress={handleLogout}
            className="bg-gray-700 p-2 rounded-xl"
          >
            <Ionicons
              name="log-out-outline"
              size={isTablet ? 22 : 18}
              color="white"
            />
          </TouchableOpacity>
        </View>
      </View>

      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
      </Stack>
    </View>
  );
}