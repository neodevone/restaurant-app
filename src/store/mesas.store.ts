// src/store/mesas.store.ts

import { create } from 'zustand';
import { Mesa, EstadoMesa } from '../types';
import { mesasApi } from '../api/mesas.api';

interface MesasStore {
  mesas:      Mesa[];
  isLoading:  boolean;
  error:      string | null;
  ultimaActualizacion: Date | null;

  // Acciones
  cargarMesas:        () => Promise<void>;
  actualizarMesa:     (mesaID: string, cambios: Partial<Mesa>) => void;
  cambiarEstadoLocal: (mesaID: string, estado: EstadoMesa) => void;
  refrescarMesa:      (mesaID: string) => Promise<void>;

  // Selectores
  mesasPorZona:   (zonaID: string) => Mesa[];
  mesasLibres:    () => Mesa[];
  mesasOcupadas:  () => Mesa[];
}

export const useMesasStore = create<MesasStore>((set, get) => ({
  mesas:               [],
  isLoading:           false,
  error:               null,
  ultimaActualizacion: null,

  cargarMesas: async () => {
    set({ isLoading: true, error: null });
    try {
      const mesas = await mesasApi.listarConPedido();
      set({ mesas, isLoading: false, ultimaActualizacion: new Date() });
    } catch {
      set({ error: 'Error al cargar mesas', isLoading: false });
    }
  },

  // Actualización optimista — refleja cambios antes de que llegue el WebSocket
  actualizarMesa: (mesaID, cambios) => {
    set(state => ({
      mesas: state.mesas.map(m =>
        m.mesaID === mesaID ? { ...m, ...cambios } : m
      ),
    }));
  },

  cambiarEstadoLocal: (mesaID, estado) => {
    get().actualizarMesa(mesaID, {
      estado,
      // Cuando la mesa queda Libre, limpiar todos los datos del pedido anterior
      ...(estado === 'Libre' ? {
        pedidoID:       null,
        numeroPedido:   null,
        mesero:         null,
        totalCuenta:    null,
        minutosOcupada: null,
        numeroPersonas: null,
      } : {}),
    });
  },

  // Recarga una sola mesa desde la API y la reemplaza en el store.
  // Se usa cuando llega MESA_ACTUALIZADA con estado 'Ocupada' porque
  // necesitamos los datos del pedido: numeroPedido, mesero, totalCuenta.
  refrescarMesa: async (mesaID) => {
    try {
      const todasLasMesas = await mesasApi.listarConPedido();
      const mesaFresh     = todasLasMesas.find(m => m.mesaID === mesaID);
      if (!mesaFresh) return;

      set(state => ({
        mesas: state.mesas.map(m => m.mesaID === mesaID ? mesaFresh : m),
      }));
    } catch { /* silencioso — la mesa se actualizará en el próximo pull-to-refresh */ }
  },


  // Selectores derivados
  mesasPorZona:  (zonaID) => get().mesas.filter(m => m.zonaID === zonaID),
  mesasLibres:   ()       => get().mesas.filter(m => m.estado === 'Libre'),
  mesasOcupadas: ()       => get().mesas.filter(m => m.estado === 'Ocupada'),
}));