import { create } from 'zustand';
import { watchConnection } from '../services/connection';

interface ConnectivityState {
  isOnline: boolean;
  /** Starts following the connection. Returns a function that stops it. */
  init: () => () => void;
}

/** Whether the phone has internet (Story_006, ADR003). Online until the phone says otherwise. */
export const useConnectivityStore = create<ConnectivityState>((set) => ({
  isOnline: true,
  init: () => watchConnection((isOnline) => set({ isOnline })),
}));
