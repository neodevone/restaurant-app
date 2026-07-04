// src/hooks/useAuth.ts

import { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { useAuthStore } from '../store/auth.store';
import { authApi } from '../api/auth.api';

// Rutas que no requieren autenticación
const RUTAS_PUBLICAS = ['login'];

// Mapa de rol → ruta raíz
const RUTA_POR_ROL: Record<string, string> = {
  Mesero:         '/(mesero)',
  Cocina:         '/(cocina)',
  Cajero:         '/(cajero)',
  Administrador:  '/(admin)',
};

export function useAuth() {
  const router   = useRouter();
  const segments = useSegments();

  const {
    token,
    usuario,
    isLoading,
    isAuthenticated,
    setAuth,
    logout,
    loadToken,
    hasRol,
    esMesero,
    esCocina,
    esCajero,
    esAdmin,
  } = useAuthStore();

  // Al montar — cargar token guardado y validarlo
  useEffect(() => {
    loadToken();
  }, []);

  // Validar token con el servidor y obtener datos frescos del usuario
  useEffect(() => {
    if (isLoading) return;

    const validarToken = async () => {
      if (!token) return;
      try {
        const usuarioActual = await authApi.me();
        // Token válido — reconstruir el estado de auth
        if (usuarioActual) {
          setAuth(token, usuarioActual as any);
        }
      } catch {
        // Token inválido o expirado
        await logout();
      }
    };

    if (token && !usuario) {
      validarToken();
    }
  }, [token, isLoading]);

  // Redirigir según el estado de autenticación
  useEffect(() => {
    if (isLoading) return;

    const enRutaPublica = segments[0] === 'login' || segments.length < 1;

    if (!isAuthenticated && !enRutaPublica) {
      router.replace('/login');
      return;
    }

    if (isAuthenticated && usuario && enRutaPublica) {
      const ruta = RUTA_POR_ROL[usuario.rol] ?? '/login';
      router.replace(ruta as any);
    }
  }, [isAuthenticated, isLoading, segments, usuario]);

  // Helpers de formato
  const nombreCompleto = usuario
    ? `${usuario.nombre} ${usuario.apellido}`
    : '';

  const rutaInicio = usuario
    ? RUTA_POR_ROL[usuario.rol] ?? '/login'
    : '/login';

  return {
    usuario,
    token,
    isLoading,
    isAuthenticated,
    nombreCompleto,
    rutaInicio,
    hasRol,
    esMesero,
    esCocina,
    esCajero,
    esAdmin,
    logout,
  };
}