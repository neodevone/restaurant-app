// src/store/cajero.store.ts
// Store mínimo para comunicar eventos WebSocket del layout al index.
// Reemplaza el patrón _refresh/initialParams que no funciona
// cuando la pantalla ya está montada.

import { create } from 'zustand';

interface CajeroStore {
  refreshCount: number;
  triggerRefresh: () => void;
}

export const useCajeroStore = create<CajeroStore>((set) => ({
  refreshCount: 0,
  triggerRefresh: () => set(state => ({ refreshCount: state.refreshCount + 1 })),
}));