/*
 * Ponte para as Memórias (1.1-c): o código das notas fica num pacote separado, carregado ao abrir uma nota ou a lista
 * delas. O resto do app vê só isto: a nota aberta (id, nome, gravação) e as funções de abrir, fechar e gravar.
 */
import { create } from 'zustand';

export type NoteSaveState = 'saved' | 'pending' | 'saving' | 'error';
export interface NoteDoc { id: string | null; title: string; save: NoteSaveState; savedAt: number }

/** Nota aberta agora (resumo, para abas, atalhos e barra de status). */
export const useNoteDoc = create<NoteDoc>(() => ({ id: null, title: '', save: 'saved', savedAt: 0 }));

type NotesState = typeof import('./memorias/state');
let loading: Promise<NotesState> | null = null;
let onConflict: (c: { id: string; title: string }) => void = () => {};

/** Carrega o pacote (uma vez) e passa a espelhar a nota aberta em useNoteDoc. */
export function loadNotes(): Promise<NotesState> {
  loading ??= import('./memorias/state').then((m) => {
    const mirror = (s: ReturnType<typeof m.useNote.getState>) => useNoteDoc.setState({ id: s.note?.id ?? null, title: s.note?.title ?? '', save: s.save, savedAt: s.savedAt });
    mirror(m.useNote.getState());
    m.useNote.subscribe(mirror);
    m.setConflictHandler((c) => onConflict(c));
    return m;
  });
  return loading;
}

/** O que fazer quando uma gravação deu conflito e o usuário pede para abrir a nota de conflito. */
export const setNoteConflictHandler = (fn: typeof onConflict) => { onConflict = fn; };
export async function openNote(id: string) { await (await loadNotes()).openNote(id); }
/** Fecha a nota aberta (gravando antes). Sem o pacote carregado, não há nota aberta. */
export async function closeNote() { if (loading) await (await loading).closeNote(); }
/** Grava o que estiver pendente na nota aberta. */
export async function flushNote() { if (loading) await (await loading).flushNote(); }
