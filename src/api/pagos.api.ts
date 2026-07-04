// src/api/pagos.api.ts

import { apiClient } from './client';
import { MetodoPago, ResumenPago, Pedido } from '../types';

export const pagosApi = {

  metodos: async (): Promise<MetodoPago[]> => {
    const res = await apiClient.get('/pagos/metodos');
    return res.data.data;
  },

  // Cajero busca una mesa — ve sus pedidos activos
  // ordenados del más antiguo (= cliente en caja) al más nuevo
  pedidosPorMesa: async (mesaID: string): Promise<Pedido[]> => {
    const res = await apiClient.get(`/pagos/mesa/${mesaID}`);
    return res.data.data;
  },

  // Cajero selecciona el pedido a cobrar.
  // En este momento la mesa pasa a Sucia en el backend.
  iniciarCobro: async (pedidoID: string): Promise<void> => {
    await apiClient.post(`/pagos/iniciar/${pedidoID}`);
  },

  resumenPedido: async (pedidoID: string): Promise<ResumenPago> => {
    const res = await apiClient.get(`/pagos/pedido/${pedidoID}`);
    return res.data.data;
  },

  registrar: async (data: {
    pedidoID:          string;
    metodoID:          string;
    montoPagado:       number;
    propina?:          number;
    referenciaExterna?: string;
  }): Promise<{ pago: any; resumen: ResumenPago }> => {
    const res = await apiClient.post('/pagos', data);
    return res.data.data;
  },
};