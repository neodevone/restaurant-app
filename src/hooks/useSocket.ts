// src/hooks/useSocket.ts

import { useEffect } from 'react';
import { useSocketStore, ROOMS } from '../store/socket.store';
import { useAuthStore } from '../store/auth.store';
import { Comanda } from '../types';

type RoomKey = keyof typeof ROOMS;

interface UseSocketOptions {
  onComandaNueva?:     (data: Comanda)                    => void;
  onComandaLista?:     (data: Comanda)                    => void;
  onComandaCancelada?: (data: { comandaID: string })      => void; // ✅
  onMesaActualizada?:  (data: any)                        => void; // ✅
  onAlertaKDS?:        (data: any)                        => void;
}

export function useSocket(room: RoomKey, options: UseSocketOptions = {}) {
  const {
    conectar,
    desconectar,
    conectado,
    setOnComandaNueva,
    setOnComandaLista,
    setOnComandaCancelada, // ✅
    setOnMesaActualizada,  // ✅
    setOnAlertaKDS,
  } = useSocketStore();

  const { isAuthenticated } = useAuthStore();

  // Registrar callbacks antes de conectar
  useEffect(() => {
    if (options.onComandaNueva)     setOnComandaNueva(options.onComandaNueva);
    if (options.onComandaLista)     setOnComandaLista(options.onComandaLista);
    if (options.onComandaCancelada) setOnComandaCancelada(options.onComandaCancelada); // ✅
    if (options.onMesaActualizada)  setOnMesaActualizada(options.onMesaActualizada);   // ✅
    if (options.onAlertaKDS)        setOnAlertaKDS(options.onAlertaKDS);
  }, []);

  // Conectar cuando el usuario está autenticado
  useEffect(() => {
    if (!isAuthenticated) return;
    conectar(room);
    return () => { desconectar(); };
  }, [isAuthenticated, room]);

  return { conectado };
}

// Hook simplificado para la pantalla de mesas
export function useSocketSala() {
  return useSocket('SALA');
}

// Hook para el KDS de cocina
export function useSocketCocina(callbacks: UseSocketOptions) {
  return useSocket('COCINA', callbacks);
}

// Hook para el dashboard del admin
export function useSocketAdmin(callbacks: UseSocketOptions) {
  return useSocket('ADMIN', callbacks);
}