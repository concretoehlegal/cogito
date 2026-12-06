/*
 * Memórias (1.1-c): a nota aberta. O texto e as etiquetas vão para o disco sozinhos, pouco depois de cada mudança, uma
 * gravação de cada vez. Se a nota mudou fora do app, o processo principal grava o texto do app numa nota de conflito:
 * aqui a nota é relida do disco e um aviso oferece abrir a de conflito.
 */
import { create } from 'zustand';
import { api, errorText, type NoteEntry } from '../api';
import { toast, useApp } from '../store';

export type NoteSave = 'saved' | 'pending' | 'saving' | 'error';
export type NoteMode = 'escrever' | 'ver';

interface NoteUi {
  note: NoteEntry | null;
  body: string; tags: string[];
  save: NoteSave; savedAt: number;
  mode: NoteMode;
  /** Todas as notas (para sugestões, "citado por" e links): relidas ao abrir e depois de gravar. */
  all: NoteEntry[];
}
export const useNote = create<NoteUi>(() => ({ note: null, body: '', tags: [], save: 'saved', savedAt: 0, mode: 'escrever', all: [] }));

let timer = 0;
let inflight: Promise<void> | null = null;
/** Chamado quando uma gravação deu conflito (para a composição do app abrir a nota de conflito). */
let onConflict: (c: { id: string; title: string }) => void = () => {};
export const setConflictHandler = (fn: typeof onConflict) => { onConflict = fn; };

export const refreshAll = () => api.notesList().then((all) => useNote.setState({ all }), () => {});

async function writeNow() {
  window.clearTimeout(timer); timer = 0;
  const s = useNote.getState();
  if (!s.note || s.save !== 'pending') return;
  const { body, tags } = s; const id = s.note.id;
  useNote.setState({ save: 'saving' });
  try {
    const r = await api.notesSave(id, { body, tags });
    const now = useNote.getState();
    if (r.conflict) {
      toast(`“${s.note.title}” mudou fora do COGITO. O que você escreveu foi guardado em “${r.conflict.title}”.`, 'error', { label: 'Abrir', run: () => onConflict(r.conflict!) });
      if (now.note?.id === id) await reload(id);
    } else if (now.note?.id === id) {
      useNote.setState(now.body === body && now.tags === tags ? { save: 'saved', savedAt: r.savedAt } : { save: 'pending' });
      if (now.body !== body || now.tags !== tags) schedule();
    }
    void refreshAll();
  } catch (e) {
    useNote.setState({ save: 'error' });
    toast(`Não foi possível salvar a nota: ${errorText(e)}`, 'error');
  }
}
function schedule(ms = 700) {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    timer = 0;
    const p: Promise<void> = (inflight ?? Promise.resolve()).then(writeNow).finally(() => { if (inflight === p) inflight = null; });
    inflight = p;
  }, ms);
}
/** Grava o que estiver pendente (ao trocar de aba, ir à Início ou fechar o app). */
export async function flushNote() {
  if (inflight) await inflight;
  if (useNote.getState().save === 'pending') await writeNow();
}

export function setBody(body: string) { useNote.setState({ body, save: 'pending' }); schedule(); }
export function setTags(tags: string[]) { useNote.setState({ tags, save: 'pending' }); schedule(300); }
export const setMode = (mode: NoteMode) => useNote.setState({ mode });

async function reload(id: string) {
  const note = await api.notesLoad(id);
  useNote.setState({ note, body: note.body, tags: note.tags, save: 'saved', savedAt: note.updatedAt });
}

export async function openNote(id: string) {
  try {
    await flushNote();
    const note = await api.notesLoad(id);
    useNote.setState({ note, body: note.body, tags: note.tags, save: 'saved', savedAt: note.updatedAt, mode: note.body.trim() ? useNote.getState().mode : 'escrever' });
    useApp.setState({ screen: 'nota' });
    void refreshAll();
  } catch (e) { toast(errorText(e), 'error'); }
}
export async function closeNote() {
  await flushNote();
  useNote.setState({ note: null, body: '', tags: [], save: 'saved' });
  useApp.setState({ screen: 'home', homeTab: 'memorias' });
}

/** Renomeia a nota aberta (grava antes; o processo principal atualiza os links das outras). */
export async function renameOpen(title: string): Promise<boolean> {
  const s = useNote.getState(); if (!s.note) return false;
  const t = title.trim();
  if (!t || t === s.note.title) return false;
  await flushNote();
  try {
    const r = await api.notesRename(s.note.id, t);
    useNote.setState((st) => (st.note ? { note: { ...st.note, title: r.title } } : st));
    toast(r.updated ? `Nome alterado. Links atualizados em ${r.updated} ${r.updated === 1 ? 'nota' : 'notas'}.` : 'Nome alterado.', 'ok');
    void refreshAll();
    return true;
  } catch (e) { toast(errorText(e), 'error'); return false; }
}
