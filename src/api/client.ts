// src/api/client.ts

import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { CONFIG } from '../constants/config';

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

// Helper para extraer el mensaje de error limpio
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ?? 'Error de conexión con el servidor';
  }
  return 'Error inesperado';
}