// src/api/comandas.api.ts

import { apiClient } from './client';
import { Comanda, ItemComanda } from '../types';

export const comandasApi = {
  kds: async (): Promise<Comanda[]> => {
    const res = await apiClient.get('/comandas/kds');
    return res.data.data;
  },

  obtener: async (comandaID: string): Promise<Comanda> => {
    const res = await apiClient.get(`/comandas/${comandaID}`);
    return res.data.data;
  },

  items: async (comandaID: string): Promise<ItemComanda[]> => {
    const res = await apiClient.get(`/comandas/${comandaID}/items`);
    return res.data.data;
  },

  historialPedido: async (pedidoID: string): Promise<Comanda[]> => {
    const res = await apiClient.get(`/comandas/pedido/${pedidoID}`);
    return res.data.data;
  },

  marcarVista:          async (id: string) =>
    apiClient.post(`/comandas/${id}/vista`),

  marcarEnPreparacion:  async (id: string) =>
    apiClient.post(`/comandas/${id}/en-preparacion`),

  marcarLista:          async (id: string) =>
    apiClient.post(`/comandas/${id}/lista`),

  marcarDespachada:     async (id: string) =>
    apiClient.post(`/comandas/${id}/despachada`),

  cambiarPrioridad:     async (id: string, prioridad: number) =>
    apiClient.patch(`/comandas/${id}/prioridad`, { prioridad }),
};