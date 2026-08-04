// src/api/comandas.api.ts
//
// Se quitaron kds, marcarVista, marcarEnPreparacion, marcarLista y
// cambiarPrioridad: esas rutas ya no existen en el backend. Eran del
// KDS, que no se usa porque el pedido se pide a cocina de viva voz.
//
// Lo que queda es el flujo real:
//   el mesero envía el pedido → comanda Pendiente
//   el mesero entrega en mesa → comanda Despachada

import { apiClient } from './client';
import { Comanda, ItemComanda } from '../types';

export const comandasApi = {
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

  /**
   * El mesero confirma que entregó TODO lo que faltaba del pedido.
   * Es el botón que usa en la práctica: llega a la mesa con la
   * bandeja y marca una sola vez.
   *
   * Sin esto, el cajero ve el pedido pero no puede cobrarlo.
   */
  marcarPedidoEntregado: async (pedidoID: string) => {
    const res = await apiClient.post(
      `/comandas/pedido/${pedidoID}/entregado`
    );
    return res.data.data;
  },

  /**
   * Entrega de UNA ronda. Sirve cuando lleva la bebida primero
   * y la comida después.
   */
  marcarDespachada: async (comandaID: string) => {
    const res = await apiClient.post(`/comandas/${comandaID}/despachada`);
    return res.data.data;
  },

  /** ¿Se puede cobrar ya? Devuelve { pendientes, entregado }. */
  pendientesPedido: async (pedidoID: string) => {
    const res = await apiClient.get(
      `/comandas/pedido/${pedidoID}/pendientes`
    );
    return res.data.data as { pendientes: number; entregado: boolean };
  },
};