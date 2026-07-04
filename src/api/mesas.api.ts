// src/api/mesas.api.ts

import { apiClient } from './client';
import { Mesa, Zona } from '../types';

export const mesasApi = {
  listarConPedido: async (): Promise<Mesa[]> => {
    const res = await apiClient.get('/mesas?conPedido=true');
    return res.data.data;
  },

  listarZonas: async (): Promise<Zona[]> => {
    const res = await apiClient.get('/mesas/zonas');
    return res.data.data;
  },

  cambiarEstado: async (mesaID: string, estado: string): Promise<Mesa> => {
    const res = await apiClient.patch(`/mesas/${mesaID}/estado`, { estado });
    return res.data.data;
  },
};