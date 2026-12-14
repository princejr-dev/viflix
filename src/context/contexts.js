import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);
export const LibraryContext = createContext(null);

export const STATUS_CONFIG = {
  plan_to_watch: { label: 'À voir', color: 'text-gray-300 bg-gray-800 border-gray-700' },
  watching: { label: 'En cours', color: 'text-sky-400 bg-sky-500/15 border-sky-500/30' },
  completed: { label: 'Terminé', color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30' },
  paused: { label: 'En pause', color: 'text-amber-400 bg-amber-500/15 border-amber-500/30' },
  dropped: { label: 'Abandonné', color: 'text-rose-400 bg-rose-500/15 border-rose-500/30' },
};

export function useAuth() {
  return useContext(AuthContext);
}

export function useLibrary() {
  return useContext(LibraryContext);
}
