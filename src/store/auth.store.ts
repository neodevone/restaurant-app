// src/store/auth.store.ts

import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { Usuario, RolSistema } from '../types';
import { TOKEN_KEY } from '../api/client';

interface AuthStore {
  token: string | null;
  usuario: Usuario | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  // Acciones
  setAuth:   (token: string, usuario: Usuario) => Promise<void>;
  logout:    () => Promise<void>;
  loadToken: () => Promise<void>;

  // Helpers
  hasRol:    (...roles: RolSistema[]) => boolean;
  esMesero:  () => boolean;
  esCocina:  () => boolean;
  esCajero:  () => boolean;
  esAdmin:   () => boolean;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  token:           null,
  usuario:         null,
  isLoading:       true,
  isAuthenticated: false,

  // Guardar sesión en memoria y en SecureStore
  setAuth: async (token, usuario) => {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    set({ token, usuario, isAuthenticated: true, isLoading: false });
  },

  // Cerrar sesión — limpia todo
  logout: async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    set({ token: null, usuario: null, isAuthenticated: false });
  },

  // Al iniciar la app — recuperar token guardado
  loadToken: async () => {
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      if (token) {
        // El token existe pero necesitamos validarlo con /me
        // Esto se hace en el _layout.tsx raíz
        set({ token, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    }
  },

  // Verificar si el usuario tiene alguno de los roles indicados
  hasRol: (...roles) => {
    const { usuario } = get();
    if (!usuario) return false;
    return roles.includes(usuario.rol);
  },

  esMesero: () => get().usuario?.rol === 'Mesero',
  esCocina: () => get().usuario?.rol === 'Cocina',
  esCajero: () => get().usuario?.rol === 'Cajero',
  esAdmin:  () => get().usuario?.rol === 'Administrador',
}));