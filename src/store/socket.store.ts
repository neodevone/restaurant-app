// src/store/socket.store.ts

import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { CONFIG } from '../constants/config';
import { Mesa, Comanda } from '../types';
import { useMesasStore } from './mesas.store';

export const ROOMS = {
  COCINA: 'cocina',
  CAJA: 'caja',
  SALA: 'sala',
  ADMIN: 'admin',
} as const;

export const EVENTOS = {
  MESA_ACTUALIZADA: 'mesa:actualizada',
  COMANDA_NUEVA: 'comanda:nueva',
  COMANDA_ACTUALIZADA: 'comanda:actualizada',
  COMANDA_LISTA: 'comanda:lista',
  COMANDA_CANCELADA: 'comanda:cancelada',
  ALERTA_KDS: 'comanda:alerta_kds',
  PEDIDO_ACTUALIZADO: 'pedido:actualizado',
  PAGO_RECIBIDO: 'pago:recibido',
  METRICAS: 'telemetria:metricas',
} as const;

// Payload del evento MESA_ACTUALIZADA
// Llega cuando el cajero inicia un cobro (mesa → Sucia)
// o cuando se cancela un pedido (mesa → Sucia)
// o cuando se confirma la entrega (llega sin mesaID, con pedidoID)
interface MesaActualizadaPayload {
  mesaID?: string;
  mesaAlias?: string;
  nuevoEstadoMesa: 'Sucia' | 'Ocupada' | 'Libre';
  pedidoID?: string;
  numeroPedido?: number;
  totalCuenta?: number;
}

interface SocketStore {
  socket: Socket | null;
  conectado: boolean;

  // Callbacks registrados por las pantallas
  onComandaNueva: ((data: Comanda) => void) | null;
  onComandaLista: ((data: Comanda) => void) | null;
  onComandaCancelada: ((data: { comandaID: string }) => void) | null;
  onMesaActualizada: ((data: MesaActualizadaPayload) => void) | null;
  onAlertaKDS: ((data: any) => void) | null;

  // Acciones
  conectar: (room: keyof typeof ROOMS) => void;
  desconectar: () => void;
  setOnComandaNueva: (fn: (data: Comanda) => void) => void;
  setOnComandaLista: (fn: (data: Comanda) => void) => void;
  setOnComandaCancelada: (fn: (data: { comandaID: string }) => void) => void;
  setOnMesaActualizada: (fn: (data: MesaActualizadaPayload) => void) => void;
  setOnAlertaKDS: (fn: (data: any) => void) => void;
}

export const useSocketStore = create<SocketStore>((set, get) => ({
  socket: null,
  conectado: false,

  onComandaNueva: null,
  onComandaLista: null,
  onComandaCancelada: null,
  onMesaActualizada: null,
  onAlertaKDS: null,

  conectar: (room) => {
    const { socket } = get();

    // Evitar doble conexión
    if (socket?.connected) {
      socket.emit('join:room', ROOMS[room]);
      return;
    }

    const newSocket = io(CONFIG.SOCKET_URL, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    newSocket.on('connect', () => {
      console.log('🔌 WebSocket conectado');
      newSocket.emit('join:room', ROOMS[room]);
      set({ conectado: true });
    });

    newSocket.on('disconnect', () => {
      console.log('🔌 WebSocket desconectado');
      set({ conectado: false });
    });

    // ── MESA_ACTUALIZADA ─────────────────────────────
    newSocket.on(EVENTOS.MESA_ACTUALIZADA, (data: MesaActualizadaPayload) => {
      const mesasStore = useMesasStore.getState();

      // Entrega confirmada (por el mesero o desde la caja): el aviso trae
      // el pedido pero no la mesa ni su estado. Se recarga el mapa para
      // que el color de la mesa cambie de "sin entregar" a "entregado".
      if (!data.mesaID) {
        mesasStore.cargarMesas();
      } else if (data.nuevoEstadoMesa === 'Ocupada') {
        // Para Ocupada no alcanza con cambiar el estado:
        // necesitamos numeroPedido, mesero, totalCuenta, etc.
        // Hacemos fetch de todas las mesas y actualizamos solo la afectada.
        mesasStore.refrescarMesa(data.mesaID);
      } else {
        // Sucia o Libre: solo cambiar el estado es suficiente
        mesasStore.cambiarEstadoLocal(data.mesaID, data.nuevoEstadoMesa);
      }

      get().onMesaActualizada?.(data);
    });

    // ── COMANDAS ─────────────────────────────────────
    newSocket.on(EVENTOS.COMANDA_NUEVA, (data: Comanda) => {
      get().onComandaNueva?.(data);
    });

    newSocket.on(EVENTOS.COMANDA_LISTA, (data: Comanda) => {
      get().onComandaLista?.(data);
    });

    newSocket.on(EVENTOS.COMANDA_CANCELADA, (data: { comandaID: string }) => {
      get().onComandaCancelada?.(data);
    });

    newSocket.on(EVENTOS.ALERTA_KDS, (data: any) => {
      get().onAlertaKDS?.(data);
    });

    set({ socket: newSocket });
  },

  desconectar: () => {
    const { socket } = get();
    socket?.disconnect();
    set({ socket: null, conectado: false });
  },

  setOnComandaNueva: (fn) => set({ onComandaNueva: fn }),
  setOnComandaLista: (fn) => set({ onComandaLista: fn }),
  setOnComandaCancelada: (fn) => set({ onComandaCancelada: fn }),
  setOnMesaActualizada: (fn) => set({ onMesaActualizada: fn }),
  setOnAlertaKDS: (fn) => set({ onAlertaKDS: fn }),
}));