import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, Text, Animated } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import '../global.css';
import { useAuth } from '../src/hooks/useAuth';

export default function RootLayout() {
  const { isLoading } = useAuth();
  const [mostrarSplash, setMostrarSplash] = useState(true);
  const opacidad = new Animated.Value(1);

  useEffect(() => {
    // Esperar mínimo 2.5 segundos y que termine isLoading
    const timer = setTimeout(() => {
      if (!isLoading) {
        fadeOut();
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [isLoading]);

  useEffect(() => {
    if (!isLoading && !mostrarSplash) return;
    if (!isLoading) {
      const timer = setTimeout(() => fadeOut(), 2500);
      return () => clearTimeout(timer);
    }
  }, [isLoading]);

  function fadeOut() {
    Animated.timing(opacidad, {
      toValue: 0,
      duration: 600,
      useNativeDriver: true,
    }).start(() => setMostrarSplash(false));
  }

  if (mostrarSplash) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Animated.View style={{
          flex: 1,
          backgroundColor: '#C0392B',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: opacidad,
        }}>
          {/* Círculos decorativos de fondo */}
          <View style={{
            position: 'absolute', top: -80, right: -80,
            width: 280, height: 280, borderRadius: 140,
            backgroundColor: 'rgba(255,255,255,0.06)',
          }} />
          <View style={{
            position: 'absolute', bottom: -60, left: -60,
            width: 220, height: 220, borderRadius: 110,
            backgroundColor: 'rgba(255,255,255,0.06)',
          }} />
          <View style={{
            position: 'absolute', top: 120, left: -40,
            width: 140, height: 140, borderRadius: 70,
            backgroundColor: 'rgba(255,255,255,0.04)',
          }} />

          {/* Icono */}
          <Text style={{ fontSize: 80, marginBottom: 24 }}>🍽️</Text>

          {/* Título cursivo */}
          <Text style={{
            fontSize: 48,
            fontStyle: 'italic',
            fontWeight: 'bold',
            color: '#fff',
            letterSpacing: 1,
            textShadowColor: 'rgba(0,0,0,0.2)',
            textShadowOffset: { width: 0, height: 2 },
            textShadowRadius: 4,
          }}>
            NeoFood
          </Text>

          {/* Subtítulo */}
          <Text style={{
            fontSize: 16,
            color: 'rgba(255,255,255,0.8)',
            letterSpacing: 4,
            textTransform: 'uppercase',
            marginTop: 4,
          }}>
            by Alyneo
          </Text>

          {/* Línea decorativa */}
          <View style={{
            width: 60, height: 3,
            backgroundColor: 'rgba(255,255,255,0.5)',
            borderRadius: 2, marginTop: 24,
          }} />
        </Animated.View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="login"    options={{ headerShown: false }} />
          <Stack.Screen name="(mesero)" options={{ headerShown: false }} />
          <Stack.Screen name="(cocina)" options={{ headerShown: false }} />
          <Stack.Screen name="(cajero)" options={{ headerShown: false }} />
          <Stack.Screen name="(admin)"  options={{ headerShown: false }} />
        </Stack>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}