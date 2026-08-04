// src/store/auth.store.ts

import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { Usuario, RolSistema } from '../types';
import { TOKEN_KEY } from '../api/client';

// ══════════════════════════════════════════════════════
//  CONTROL DE ACCESO
//
//  Esta app es la herramienta de sala. Solo entran meseros.
//  El administrador se permite para poder probar desde el
//  celular sin tener que crear un usuario mesero falso.
//
//  Ojo: esto es comodidad, no seguridad. La API sigue
//  aceptando a un cajero que se autentique por otro medio.
//  El blindaje real, si algún día hace falta, va en el backend.
// ══════════════════════════════════════════════════════
export const ROLES_PERMITIDOS: RolSistema[] = ['Mesero', 'Administrador'] as RolSistema[];

export class RolNoPermitidoError extends Error {
  rol: string;
  constructor(rol: string) {
    super(
      `Esta aplicación es solo para meseros.\n` +
      `Tu usuario tiene el rol "${rol}".`
    );
    this.name = 'RolNoPermitidoError';
    this.rol = rol;
  }
}

export function rolPermitido(rol?: string | null): boolean {
  if (!rol) return false;
  return (ROLES_PERMITIDOS as string[]).includes(rol);
}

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

  // Guardar sesión en memoria y en SecureStore.
  // Es el único punto por el que pasan el login por usuario,
  // el login por PIN y la restauración de sesión, así que el
  // filtro de rol vive aquí y no hay forma de esquivarlo.
  setAuth: async (token, usuario) => {
    if (!rolPermitido(usuario?.rol)) {
      // No se guarda nada: si se persistiera el token, la próxima
      // apertura de la app entraría sin volver a preguntar.
      await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
      set({
        token: null,
        usuario: null,
        isAuthenticated: false,
        isLoading: false,
      });
      throw new RolNoPermitidoError(usuario?.rol ?? 'desconocido');
    }

    await SecureStore.setItemAsync(TOKEN_KEY, token);
    set({ token, usuario, isAuthenticated: true, isLoading: false });
  },

  // Cerrar sesión — limpia todo
  logout: async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    set({ token: null, usuario: null, isAuthenticated: false });
  },

  // Al iniciar la app — recuperar token guardado.
  // El token se valida contra /me en useAuth, y ahí vuelve a
  // pasar por setAuth: una sesión vieja de cajero se corta ahí.
  loadToken: async () => {
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      if (token) {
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