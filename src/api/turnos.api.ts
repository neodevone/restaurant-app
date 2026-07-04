// src/api/turnos.api.ts

import { apiClient } from './client';
import { Turno } from '../types';

export const turnosApi = {
  activo: async (): Promise<Turno | null> => {
    const res = await apiClient.get('/turnos/activo');
    return res.data.data;
  },

  abrir: async (montoInicial: number): Promise<Turno> => {
    const res = await apiClient.post('/turnos/abrir', { montoInicial });
    return res.data.data;
  },

  cerrar: async (
    turnoID: string,
    montoFinal: number,
    observaciones?: string
  ): Promise<Turno> => {
    const res = await apiClient.post(`/turnos/${turnoID}/cerrar`, {
      montoFinal,
      observaciones,
    });
    return res.data.data;
  },

  resumen: async (turnoID: string) => {
    const res = await apiClient.get(`/turnos/${turnoID}/resumen`);
    return res.data.data;
  },
};