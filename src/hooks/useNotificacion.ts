// src/hooks/useNotificacion.ts

import { useEffect, useRef } from 'react';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';

export function useNotificacion() {
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    // Configurar audio para que suene aunque el teléfono esté en silencio
    Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      shouldDuckAndroid: false,
    });

    return () => {
      // Liberar memoria al desmontar
      soundRef.current?.unloadAsync();
    };
  }, []);

  async function notificar() {
    try {
      // 1. Vibración fuerte tipo notificación
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // 2. Sonido — usamos un beep del sistema
      const { sound } = await Audio.Sound.createAsync(
        { uri: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.mp3' },
        { shouldPlay: true, volume: 1.0 }
      );
      soundRef.current = sound;

      // Liberar después de reproducir
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync();
        }
      });

    } catch (err) {
      // Si falla el sonido, al menos vibra
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
  }

  return { notificar };
}