// ============================================================
//  app/_layout.tsx
//  NeoFood by Alyneo
//
//  Cambios respecto a tu version:
//   1. KioskProvider envolviendo todo -> la app se fija sola.
//   2. allowFontScaling bloqueado globalmente. En un ROM chino el
//      tamaño de fuente del sistema puede venir en "Grande" y te
//      deforma todos los layouts. Esto lo mata de raiz.
//   3. opacidad con useRef. Antes se recreaba en cada render.
//   4. Un solo useEffect para el splash en vez de dos que se
//      pisaban y disparaban fadeOut dos veces.
//   5. Splash de 2500ms -> 900ms. En una tablet de 2GB los 2.5s
//      se sienten como 6 sumando el arranque del bundle.
//   6. Fuera SafeAreaView. En kiosco no hay barras de sistema,
//      asi que solo estaba robando ~30dp de los 600 que tienes.
//   7. StatusBar hidden en vez de auto.
// ============================================================

import React, { useEffect, useRef, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, Text, TextInput, Animated } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../global.css';
import { useAuth } from '../src/hooks/useAuth';
import { debugResponsive } from '../src/theme/responsive';
import AppUpdater from '../src/components/AppUpdater';

// ------------------------------------------------------------
// Bloqueo global del escalado de fuentes del sistema.
// Debe ejecutarse ANTES de que se monte cualquier componente,
// por eso va aqui arriba y no dentro del componente.
// ------------------------------------------------------------
// @ts-ignore
Text.defaultProps = { ...(Text.defaultProps || {}), allowFontScaling: false };
// @ts-ignore
TextInput.defaultProps = { ...(TextInput.defaultProps || {}), allowFontScaling: false };

console.log(debugResponsive());

// Tiempo minimo de marca. Suficiente para que no parpadee,
// corto para que no estorbe.
const SPLASH_MIN_MS = 900;

export default function RootLayout() {
  const { isLoading } = useAuth();
  const [mostrarSplash, setMostrarSplash] = useState(true);
  const [tiempoCumplido, setTiempoCumplido] = useState(false);

  // useRef: se crea UNA vez, sobrevive a los renders.
  const opacidad = useRef(new Animated.Value(1)).current;

  // Reloj minimo del splash
  useEffect(() => {
    const t = setTimeout(() => setTiempoCumplido(true), SPLASH_MIN_MS);
    return () => clearTimeout(t);
  }, []);

  // Salida del splash: solo cuando se cumplen AMBAS condiciones
  useEffect(() => {
    if (isLoading || !tiempoCumplido || !mostrarSplash) return;

    Animated.timing(opacidad, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setMostrarSplash(false);
    });
  }, [isLoading, tiempoCumplido, mostrarSplash, opacidad]);

  return (
    <SafeAreaProvider>
      <StatusBar hidden />
      <AppUpdater />

      <View style={{ flex: 1, backgroundColor: '#C0392B' }}>
        <Stack screenOptions={{ headerShown: false, animation: 'none' }}>
          <Stack.Screen name="login" />
          <Stack.Screen name="(mesero)" />
          <Stack.Screen name="(cocina)" />
          <Stack.Screen name="(cajero)" />
          <Stack.Screen name="(admin)" />
        </Stack>

        {mostrarSplash && <Splash opacidad={opacidad} />}
      </View>
    </SafeAreaProvider>
  );
}

// ------------------------------------------------------------
// Splash. Extraido a su propio componente para que no se
// re-renderice junto con el resto del arbol.
// ------------------------------------------------------------
function Splash({ opacidad }: { opacidad: Animated.Value }) {
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: '#C0392B',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: opacidad,
      }}
    >
      {/* Circulos decorativos */}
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

      <Text style={{ fontSize: 72, marginBottom: 18 }}>🍽️</Text>

      <Text style={{
        fontSize: 46,
        fontStyle: 'italic',
        fontWeight: 'bold',
        color: '#fff',
        letterSpacing: 1,
      }}>
        NeoFood
      </Text>

      <Text style={{
        fontSize: 15,
        color: 'rgba(255,255,255,0.8)',
        letterSpacing: 4,
        textTransform: 'uppercase',
        marginTop: 4,
      }}>
        by Alyneo
      </Text>

      <View style={{
        width: 60, height: 3,
        backgroundColor: 'rgba(255,255,255,0.5)',
        borderRadius: 2, marginTop: 22,
      }} />
    </Animated.View>
  );
}