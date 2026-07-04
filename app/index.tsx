// app/index.tsx
// Redirige automáticamente según el estado de sesión

import { Redirect } from 'expo-router';
import { useAuthStore } from '../src/store/auth.store';

export default function Index() {
  const { isAuthenticated, usuario } = useAuthStore();

  if (!isAuthenticated || !usuario) {
    return <Redirect href="/login" />;
  }

  const RUTA_POR_ROL: Record<string, any> = {
    Mesero:        '/(mesero)',
    Cocina:        '/(cocina)',
    Cajero:        '/(cajero)',
    Administrador: '/(admin)',
  };

  return <Redirect href={RUTA_POR_ROL[usuario.rol] ?? '/login'} />;
}