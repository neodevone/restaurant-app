// src/constants/config.ts

const DEV_API_URL    = 'https://restaurant.alyneos.com'; // ← cambia por tu IP local
const DEV_SOCKET_URL = 'https://restaurant.alyneos.com';

//const DEV_API_URL    = 'http://192.168.1.11:3001'; // ← cambia por tu IP local
//const DEV_SOCKET_URL = 'http://192.168.1.11:3001';

export const CONFIG = {
  API_URL:    __DEV__ ? DEV_API_URL    : 'https://restaurant.alyneos.com',
  SOCKET_URL: __DEV__ ? DEV_SOCKET_URL : 'https://restaurant.alyneos.com',
  TIMEOUT:    15000,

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