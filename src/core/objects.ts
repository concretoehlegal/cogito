/*
 * Registro de objetos na interface (1.0-e): a lista de livros e campanhas do processo principal
 * (electron/core/workspace.cjs), com favorito e última abertura. Usada por Recentes, Favoritos e pelas estrelas.
 */
import { create } from 'zustand';
import { api, type ObjectEntry } from '../api';

export const useObjects = create<{ items: ObjectEntry[]; loaded: boolean }>(() => ({ items: [], loaded: false }));

let pending: Promise<void> | null = null;
/** Relê o registro (várias chamadas seguidas viram uma só). */
export function refreshObjects(): Promise<void> {
  pending ??= api.objectsList().then(
    (items) => { useObjects.setState({ items, loaded: true }); },
    () => { useObjects.setState({ loaded: true }); },
  ).finally(() => { pending = null; });
  return pending;
}

export async function setFavorite(id: string, on: boolean) {
  useObjects.setState((s) => ({ items: s.items.map((e) => (e.id === id ? { ...e, favorite: on } : e)) }));
  try { await api.objectsFavorite(id, on); } finally { void refreshObjects(); }
}

/** Registra que o objeto abriu agora (para Recentes). */
export function touchObject(id: string) {
  api.objectsTouch(id).then(() => refreshObjects(), () => {});
}

export const isFavorite = (items: ObjectEntry[], id: string) => items.some((e) => e.id === id && e.favorite);
