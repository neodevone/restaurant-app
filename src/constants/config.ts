// src/constants/config.ts

// Servidor de producción (Cloudflare Tunnel → API del restaurante).
// La API y el WebSocket van por el mismo dominio.
const PROD_URL = 'https://api.krocobroaster.com';

// En desarrollo apunta a producción salvo que se cambie por la IP local:
const DEV_API_URL    = PROD_URL; // ← o 'http://192.168.1.12:3001'
const DEV_SOCKET_URL = PROD_URL; // ← o 'http://192.168.1.12:3001'

export const CONFIG = {
  API_URL:    __DEV__ ? DEV_API_URL    : PROD_URL,
  SOCKET_URL: __DEV__ ? DEV_SOCKET_URL : PROD_URL,
  TIMEOUT:    15000,

  // Servidor de actualizaciones OTA (APK). Ver D:\projects\Alyneo\update-server
  UPDATE_SERVER_URL: 'https://updates.alyneos.com',
  UPDATE_API_KEY: '', // debe coincidir con API_KEY del update-server si se define

  // Umbrales del semáforo KDS (en minutos)
  KDS: {
    VERDE:    10,
    AMARILLO: 20,
  },

  // Colores del semáforo
  SEMAFORO: {
    VERDE:    '#1E8449',
    AMARILLO: '#B7950B',
    ROJO:     '#922B21',
  },

  // Intervalo de refresco del dashboard (ms)
  DASHBOARD_REFRESH: 30000,

  // Intervalo de refresco del KDS (ms)
  KDS_REFRESH: 5000,
};