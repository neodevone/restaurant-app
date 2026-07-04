// src/api/articulos.api.ts

import { apiClient } from './client';
import { Articulo, Categoria } from '../types';

export const articulosApi = {
  listarCategorias: async (): Promise<Categoria[]> => {
    const res = await apiClient.get('/articulos/categorias');
    return res.data.data;
  },

  listar: async (soloActivos = true, categoriaID?: string): Promise<Articulo[]> => {
    const params = new URLSearchParams();
    if (soloActivos) params.append('soloActivos', 'true');
    if (categoriaID) params.append('categoriaID', categoriaID);
    const res = await apiClient.get(`/articulos?${params.toString()}`);
    return res.data.data;
  },
};