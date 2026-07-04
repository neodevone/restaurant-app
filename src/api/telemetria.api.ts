// src/api/telemetria.api.ts

import { apiClient } from './client';
import {
  MetricasHoy, VentaPorHora, RendimientoMesero,
  TopArticulo, EstadoMesasResumen, AlertaKDS
} from '../types';

export const telemetriaApi = {
  dashboard: async (fecha?: string) => {
    const res = await apiClient.get('/telemetria/dashboard', {
      params: fecha ? { fecha } : {},
    });
    return res.data.data;
  },

  metricasHoy: async (): Promise<MetricasHoy> => {
    const res = await apiClient.get('/telemetria/metricas/hoy');
    return res.data.data;
  },

  ventasPorHora: async (fecha?: string): Promise<VentaPorHora[]> => {
    const res = await apiClient.get('/telemetria/ventas/horas', {
      params: fecha ? { fecha } : {},
    });
    return res.data.data;
  },

  meseros: async (): Promise<RendimientoMesero[]> => {
    const res = await apiClient.get('/telemetria/meseros');
    return res.data.data;
  },

  topArticulos: async (): Promise<TopArticulo[]> => {
    const res = await apiClient.get('/telemetria/articulos/top');
    return res.data.data;
  },

  estadoMesas: async (): Promise<EstadoMesasResumen> => {
    const res = await apiClient.get('/telemetria/mesas/estado');
    return res.data.data;
  },

  alertasKDS: async (): Promise<AlertaKDS[]> => {
    const res = await apiClient.get('/telemetria/alertas/kds');
    return res.data.data;
  },

  semanal: async () => {
    const res = await apiClient.get('/telemetria/ventas/semanal');
    return res.data.data;
  },
};
