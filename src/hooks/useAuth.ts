// src/hooks/useAuth.ts

import { useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { useAuthStore, RolNoPermitidoError } from '../store/auth.store';
import { authApi } from '../api/auth.api';

// Rutas que no requieren autenticación
const RUTAS_PUBLICAS = ['login'];

// Mapa de rol → ruta raíz.
// Solo entran Mesero y Administrador (ver ROLES_PERMITIDOS en el store),
// y el administrador aterriza en la vista de mesero porque esta app es
// la herramienta de sala. Si tu sección (admin) está terminada y quieres
// que caiga ahí, cambia esa línea por '/(admin)'.
const RUTA_POR_ROL: Record<string, string> = {
  Mesero:        '/(mesero)',
  Administrador: '/(admin)',
};

export function useAuth() {
  const router   = useRouter();
  const segments = useSegments();

  // Evita que el aviso de rol se muestre dos veces si el efecto
  // se vuelve a ejecutar antes de terminar la redirección
  const avisoMostrado = useRef(false);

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

  // Al montar — cargar token guardado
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

        // El await es indispensable: sin él, un rechazo de setAuth
        // queda como promesa sin manejar y la sesión no se corta.
        if (usuarioActual) {
          await setAuth(token, usuarioActual as any);
        }
      } catch (err) {
        // Sesión vieja de un rol que ya no puede entrar
        if (err instanceof RolNoPermitidoError && !avisoMostrado.current) {
          avisoMostrado.current = true;
          Alert.alert('Acceso no permitido', err.message);
        }
        await logout();
        router.replace('/login');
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
      avisoMostrado.current = false;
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