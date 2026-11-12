// src/api/pedidos.api.ts

import { apiClient, conReintento } from './client';
import { Pedido, DetallePedido, ItemCarrito } from '../types';

export const pedidosApi = {
  listar: async (params?: {
    estado?: string;
    mesaID?: string;
  }): Promise<Pedido[]> => {
    const res = await apiClient.get('/pedidos', { params });
    return res.data.data;
  },

  obtener: async (pedidoID: string): Promise<Pedido> => {
    const res = await apiClient.get(`/pedidos/${pedidoID}`);
    return res.data.data;
  },

  detalle: async (pedidoID: string): Promise<DetallePedido[]> => {
    const res = await apiClient.get(`/pedidos/${pedidoID}/detalle`);
    return res.data.data;
  },

  abrir: async (data: {
    mesaID?: string;
    tipoPedido?: string;
    nombreCliente?: string;
    numeroPersonas?: number;
    notasGenerales?: string;
    items: ItemCarrito[];
    // Identificador del envío: el mismo en todos los reintentos de este
    // envío, para que el servidor nunca cree el pedido dos veces.
    idEnvio: string;
  }): Promise<Pedido & { repetido?: boolean }> => {
    const payload = {
      ...data,
      items: data.items.map(item => ({
        articuloID: item.articuloID,
        cantidad: item.cantidad,
        // Si no hay nota, no enviar el campo — Joi lo acepta como opcional
        ...(item.notasEspeciales && item.notasEspeciales.trim()
          ? { notasEspeciales: item.notasEspeciales.trim() }
          : {}
        ),
      })),
    };
    const res = await conReintento(() => apiClient.post('/pedidos', payload));
    return res.data.data;
  },

  agregarRonda: async (
    pedidoID: string,
    items: ItemCarrito[],
    idEnvio: string
  ): Promise<{ pedido: Pedido; numeroRonda: number; repetido?: boolean }> => {
    const payload = {
      idEnvio,
      items: items.map(item => ({
        articuloID: item.articuloID,
        cantidad: item.cantidad,
        ...(item.notasEspeciales && item.notasEspeciales.trim()
          ? { notasEspeciales: item.notasEspeciales.trim() }
          : {}
        ),
      })),
    };
    const res = await conReintento(() => apiClient.post(`/pedidos/${pedidoID}/ronda`, payload));
    return res.data.data;
  },

  solicitarCuenta: async (pedidoID: string): Promise<Pedido> => {
    const res = await apiClient.post(`/pedidos/${pedidoID}/solicitar-cuenta`);
    return res.data.data;
  },

  cancelar: async (pedidoID: string): Promise<void> => {
    await apiClient.post(`/pedidos/${pedidoID}/cancelar`);
  },

  // Quita un artículo del pedido. El backend recalcula el total de
  // inmediato — no hay que sumar nada a mano en la app.
  cancelarItem: async (
    pedidoID: string,
    detalleID: string,
    motivo: string
  ): Promise<void> => {
    await apiClient.post(`/pedidos/${pedidoID}/items/${detalleID}/cancelar`, { motivo });
  },
};