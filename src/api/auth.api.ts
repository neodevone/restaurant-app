// src/api/auth.api.ts

import { apiClient } from './client';
import { AuthState } from '../types';

export const authApi = {
  login: async (usuario: string, password: string): Promise<AuthState> => {
    const res = await apiClient.post('/auth/login', { usuario, password });
    return res.data.data;
  },

  loginPIN: async (pin: string): Promise<AuthState> => {
    const res = await apiClient.post('/auth/login-pin', { pin });
    return res.data.data;
  },

  me: async (): Promise<AuthState['usuario']> => {
    const res = await apiClient.get('/auth/me');
    return res.data.data;
  },
};