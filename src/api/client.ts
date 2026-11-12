// src/api/client.ts

import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { CONFIG } from '../constants/config';
import { explicarError, esFallaDeRed } from '../utils/mensajes';

export const TOKEN_KEY = 'restaurante_token';

export const apiClient = axios.create({
  baseURL: `${CONFIG.API_URL}/api`,
  timeout: CONFIG.TIMEOUT,
  headers: { 'Content-Type': 'application/json' },
});

// ── Interceptor REQUEST — agrega JWT automáticamente ─
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Interceptor RESPONSE — manejo global de errores ──
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message: string }>) => {
    if (error.response?.status === 401) {
      // Token expirado — limpiar sesión
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      // El store de auth detectará esto y redirigirá al login
    }
    return Promise.reject(error);
  }
);

// Mensaje amable para el usuario (sin códigos ni la palabra "Error").
// La traducción vive en src/utils/mensajes.ts; el detalle técnico va a consola.
export function getErrorMessage(error: unknown): string {
  return explicarError(error).mensaje;
}

/**
 * Ejecuta un envío idempotente (lleva idEnvio) y lo reintenta si no hubo
 * respuesta (timeout, sin señal). Es seguro reintentar: el servidor
 * reconoce el idEnvio y no duplica. Si el servidor SÍ respondió (aunque
 * sea un rechazo), no se reintenta.
 */
export async function conReintento<T>(enviar: () => Promise<T>, reintentos = 1): Promise<T> {
  for (let intento = 0; ; intento++) {
    try {
      return await enviar();
    } catch (err) {
      if (intento >= reintentos || !esFallaDeRed(err)) throw err;
      await new Promise((r) => setTimeout(r, 1500 * (intento + 1)));
    }
  }
}