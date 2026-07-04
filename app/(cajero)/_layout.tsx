// app/(cajero)/_layout.tsx

import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/auth.store';
import { useSocketStore, EVENTOS } from '../../src/store/socket.store';
import { useCajeroStore } from '../../src/store/cajero.store';
import { useResponsive } from '../../src/hooks/useResponsive';
import { turnosApi } from '../../src/api/turnos.api';
import { Turno } from '../../src/types';

export default function CajeroLayout() {
  const { usuario, logout } = useAuthStore();
  const { fontSize, isTablet } = useResponsive();
  const router = useRouter();

  const { conectar, desconectar, setOnMesaActualizada, conectado } = useSocketStore();
  const { triggerRefresh } = useCajeroStore();

  const [turno, setTurno] = useState<Turno | null>(null);

  useEffect(() => {
    turnosApi.activo().then(setTurno).catch(() => {});
  }, []);

  useEffect(() => {
    setOnMesaActualizada(() => {
      triggerRefresh();
    });
    conectar('CAJA');
    return () => { desconectar(); };
  }, []);

  useEffect(() => {
    if (!conectado) return;
    const socket = useSocketStore.getState().socket;
    if (!socket) return;

    const onPedidoActualizado = () => triggerRefresh();
    const onPagoRecibido = (payload: { totalVentas?: number }) => {
      if (payload?.totalVentas !== undefined) {
        setTurno(prev => prev ? { ...prev, totalVentas: payload.totalVentas! } : prev);
      }
      triggerRefresh();
    };
    const onTurnoCerrado = () => setTurno(null);

    socket.on(EVENTOS.PEDIDO_ACTUALIZADO, onPedidoActualizado);
    socket.on(EVENTOS.PAGO_RECIBIDO,      onPagoRecibido);
    socket.on('turno:cerrado',            onTurnoCerrado);

    return () => {
      socket.off(EVENTOS.PEDIDO_ACTUALIZADO, onPedidoActualizado);
      socket.off(EVENTOS.PAGO_RECIBIDO,      onPagoRecibido);
      socket.off('turno:cerrado',            onTurnoCerrado);
    };
  }, [conectado]);

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  return (
    <View className="flex-1 bg-neutral">
      <View className="bg-primary flex-row items-center justify-between px-6 py-3">
        <View className="flex-row items-center gap-3">
          <Text style={{ fontSize: isTablet ? 28 : 22 }}>💳</Text>
          <View>
            <Text className="text-white font-bold" style={{ fontSize: fontSize.lg }}>
              Caja
            </Text>
            <Text className="text-blue-200" style={{ fontSize: fontSize.xs }}>
              {turno
                ? `Turno abierto · $${turno.totalVentas.toLocaleString()} en ventas`
                : 'Sin turno activo'}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-3">
          <View className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl
            ${turno ? 'bg-success/30' : 'bg-danger/30'}`}>
            <View className={`w-2 h-2 rounded-full ${turno ? 'bg-success' : 'bg-danger'}`} />
            <Text className="text-white font-semibold" style={{ fontSize: fontSize.xs }}>
              {turno ? 'Turno abierto' : 'Sin turno'}
            </Text>
          </View>
          <Text className="text-blue-200" style={{ fontSize: fontSize.sm }}>
            {usuario?.nombre}
          </Text>
          <TouchableOpacity onPress={handleLogout} className="bg-white/20 p-2 rounded-xl">
            <Ionicons name="log-out-outline" size={isTablet ? 22 : 18} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      <View className="bg-white flex-row border-b border-gray-100 px-4">
        {[
          { label: 'Por cobrar', icon: 'receipt-outline', ruta: '/(cajero)'       },
          { label: 'Turno',      icon: 'cash-outline',    ruta: '/(cajero)/turno' },
        ].map(({ label, icon, ruta }) => (
          <TouchableOpacity
            key={ruta}
            onPress={() => router.push(ruta as any)}
            className="flex-row items-center gap-2 px-5 py-3 mr-2"
          >
            <Ionicons name={icon as any} size={isTablet ? 20 : 18} color="#1B4F72" />
            <Text className="text-primary font-semibold" style={{ fontSize: fontSize.sm }}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="turno" />
        <Stack.Screen name="cobrar/[id]" />
      </Stack>
    </View>
  );
}