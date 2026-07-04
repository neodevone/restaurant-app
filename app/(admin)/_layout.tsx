// app/(admin)/_layout.tsx

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/auth.store';
import { useSocketStore } from '../../src/store/socket.store';
import { useResponsive } from '../../src/hooks/useResponsive';

export default function AdminLayout() {
  const { usuario, logout } = useAuthStore();
  const { conectado }       = useSocketStore();
  const { isTablet, fontSize } = useResponsive();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  return (
    <View className="flex-1 bg-neutral">

      {/* ── Header ──────────────────────────── */}
      <View className="bg-primary flex-row items-center
                       justify-between px-6 py-3">

        <View className="flex-row items-center gap-3">
          <Text style={{ fontSize: isTablet ? 28 : 22 }}>📊</Text>
          <View>
            <Text className="text-white font-bold"
              style={{ fontSize: fontSize.lg }}
            >
              Dashboard
            </Text>
            <View className="flex-row items-center gap-1.5">
              <View className={`w-2 h-2 rounded-full ${
                conectado ? 'bg-success' : 'bg-warning'
              }`} />
              <Text className="text-blue-200"
                style={{ fontSize: fontSize.xs }}
              >
                {conectado ? 'En vivo' : 'Actualizando...'}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row items-center gap-3">
          <Text className="text-blue-200"
            style={{ fontSize: fontSize.sm }}
          >
            {usuario?.nombre} {usuario?.apellido}
          </Text>
          <TouchableOpacity
            onPress={handleLogout}
            className="bg-white/20 p-2 rounded-xl"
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