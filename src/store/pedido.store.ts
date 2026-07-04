// src/store/pedido.store.ts
// Este store maneja el carrito mientras el mesero construye el pedido

import { create } from 'zustand';
import { ItemCarrito, Mesa } from '../types';

interface PedidoStore {
  // Mesa seleccionada
  mesaSeleccionada: Mesa | null;

  // Carrito de ítems
  items: ItemCarrito[];

  // Configuración del pedido
  tipoPedido:     'Mesa' | 'Para Llevar' | 'Domicilio';
  nombreCliente:  string;
  numeroPersonas: number;
  notasGenerales: string;

  // Acciones — mesa
  seleccionarMesa: (mesa: Mesa | null) => void;

  // Acciones — carrito
  agregarItem:    (item: Omit<ItemCarrito, 'cantidad'>) => void;
  quitarItem:     (articuloID: number) => void;  // ← string → number
  incrementar:    (articuloID: number) => void;  // ← string → number
  decrementar:    (articuloID: number) => void;  // ← string → number
  actualizarNota: (articuloID: number, nota: string) => void;  // ← string → number
  limpiarCarrito:  () => void;

  // Configuración
  setTipoPedido:     (tipo: 'Mesa' | 'Para Llevar' | 'Domicilio') => void;
  setNombreCliente:  (nombre: string) => void;
  setNumeroPersonas: (numero: number) => void;
  setNotasGenerales: (notas: string) => void;

  // Selectores
  totalItems:    () => number;
  subtotal:      () => number;
  totalCuenta:   () => number;
  itemCount:      (articuloID: number) => number;  // ← string → number
}

const IVA_DEFAULT = 0.19;

export const usePedidoStore = create<PedidoStore>((set, get) => ({
  mesaSeleccionada: null,
  items:            [],
  tipoPedido:       'Mesa',
  nombreCliente:    '',
  numeroPersonas:   1,
  notasGenerales:   '',

  seleccionarMesa: (mesa) => set({ mesaSeleccionada: mesa }),

  agregarItem: (nuevoItem) => {
    const { items } = get();
    const existente = items.find(i => i.articuloID === nuevoItem.articuloID);

    if (existente) {
      // Si ya existe, solo incrementa la cantidad
      set({
        items: items.map(i =>
          i.articuloID === nuevoItem.articuloID
            ? { ...i, cantidad: i.cantidad + 1 }
            : i
        ),
      });
    } else {
      set({ items: [...items, { ...nuevoItem, cantidad: 1 }] });
    }
  },

  quitarItem: (articuloID) => {
    set(state => ({
      items: state.items.filter(i => i.articuloID !== articuloID),
    }));
  },

  incrementar: (articuloID) => {
    set(state => ({
      items: state.items.map(i =>
        i.articuloID === articuloID
          ? { ...i, cantidad: i.cantidad + 1 }
          : i
      ),
    }));
  },

  decrementar: (articuloID) => {
    const { items } = get();
    const item = items.find(i => i.articuloID === articuloID);

    if (!item) return;

    if (item.cantidad <= 1) {
      // Si llega a 0 lo elimina del carrito
      get().quitarItem(articuloID);
    } else {
      set({
        items: items.map(i =>
          i.articuloID === articuloID
            ? { ...i, cantidad: i.cantidad - 1 }
            : i
        ),
      });
    }
  },

  actualizarNota: (articuloID, nota) => {
    set(state => ({
      items: state.items.map(i =>
        i.articuloID === articuloID
          ? { ...i, notasEspeciales: nota }
          : i
      ),
    }));
  },

  limpiarCarrito: () => set({
    items:            [],
    mesaSeleccionada: null,
    tipoPedido:       'Mesa',
    nombreCliente:    '',
    numeroPersonas:   1,
    notasGenerales:   '',
  }),

  setTipoPedido:     (tipoPedido)     => set({ tipoPedido }),
  setNombreCliente:  (nombreCliente)  => set({ nombreCliente }),
  setNumeroPersonas: (numeroPersonas) => set({ numeroPersonas }),
  setNotasGenerales: (notasGenerales) => set({ notasGenerales }),

  // Selectores calculados
  totalItems: () =>
    get().items.reduce((sum, i) => sum + i.cantidad, 0),

  subtotal: () =>
    get().items.reduce((sum, i) => sum + i.precioVenta * i.cantidad, 0),

  totalCuenta: () => {
    const sub = get().subtotal();
    return sub + sub * IVA_DEFAULT;
  },

  itemCount: (articuloID) =>
    get().items.find(i => i.articuloID === articuloID)?.cantidad ?? 0,
}));