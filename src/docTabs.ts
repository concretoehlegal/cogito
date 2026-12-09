/*
 * Abas de documento da shell (ADR-018): vários livros, notas, quadros e campanhas abertos ao mesmo tempo. Só o da aba ativa fica
 * carregado na memória; os outros ficam gravados no disco. Trocar de aba grava o atual e reabre o outro do disco (o
 * desfazer não sobrevive à troca); ir à Início grava e deixa a aba aberta; fechar a aba grava e tira a aba.
 * Fica fora do Core porque conhece os módulos (Escrita, Quadro e Memórias, RPG): é a composição do App; a shell só recebe a lista.
 */
import { create } from 'zustand';
import { confirmDialog } from './components/ui';
import { closeBook, openBook, setHomeTab, useApp, type HomeTab } from './store';
import type { BookMeta } from './model';
import { closePlan, openPlan, useRpgDoc } from './rpgBridge';
import { closeNote, openNote, useNoteDoc } from './notesBridge';
import { closeBoard, openBoard, useBoardDoc } from './boardsBridge';

export type DocKind = 'livro' | 'campanha' | 'nota' | 'quadro';
export interface DocRef { kind: DocKind; id: string }
export interface DocTab extends DocRef { title: string }

export const useDocTabs = create<{ tabs: DocTab[] }>(() => ({ tabs: [] }));
const same = (a: DocRef, b: DocRef) => a.kind === b.kind && a.id === b.id;

/** Documento carregado agora (o da aba ativa), se houver. */
export function activeDoc(): DocRef | null {
  const s = useApp.getState();
  if (s.screen === 'editor' && s.book) return { kind: 'livro', id: s.book.id };
  const plan = useRpgDoc.getState().id;
  if (s.screen === 'plano' && plan) return { kind: 'campanha', id: plan };
  const note = useNoteDoc.getState().id;
  if (s.screen === 'nota' && note) return { kind: 'nota', id: note };
  const board = useBoardDoc.getState().id;
  if (s.screen === 'quadro' && board) return { kind: 'quadro', id: board };
  return null;
}

/** Registra a aba de um documento que abriu, ou atualiza o nome dela. */
export function trackOpen(tab: DocTab) {
  useDocTabs.setState((st) => {
    const i = st.tabs.findIndex((t) => same(t, tab));
    if (i < 0) return { tabs: [...st.tabs, tab] };
    if (st.tabs[i].title === tab.title) return st;
    const tabs = st.tabs.slice(); tabs[i] = tab;
    return { tabs };
  });
}

/** Lista de livros atualizada: abas de livros apagados saem; renomeados ganham o nome novo. */
export function syncBooks(books: BookMeta[]) {
  useDocTabs.setState((st) => {
    const tabs = st.tabs.flatMap((t) => {
      if (t.kind !== 'livro') return [t];
      const b = books.find((x) => x.id === t.id);
      return !b ? [] : b.title === t.title ? [t] : [{ ...t, title: b.title }];
    });
    return tabs.length === st.tabs.length && tabs.every((t, i) => t === st.tabs[i]) ? st : { tabs };
  });
}

/** Notas ou quadros do registro mudaram: abas dos excluídos saem; os renomeados ganham o nome novo. */
export function syncKind(kind: 'nota' | 'quadro', items: { id: string; title: string }[]) {
  useDocTabs.setState((st) => {
    const tabs = st.tabs.flatMap((t) => {
      if (t.kind !== kind) return [t];
      const n = items.find((x) => x.id === t.id);
      return !n ? [] : n.title === t.title ? [t] : [{ ...t, title: n.title }];
    });
    return tabs.length === st.tabs.length && tabs.every((t, i) => t === st.tabs[i]) ? st : { tabs };
  });
}

const drop = (doc: DocRef) => useDocTabs.setState((st) => ({ tabs: st.tabs.filter((t) => !same(t, doc)) }));

/**
 * Grava e descarrega o documento ativo (a aba continua); a Início fica na lista daquele tipo de documento (livros, notas
 * ou campanhas). Falso se o livro não gravou e o usuário preferiu ficar.
 */
async function parkActive(): Promise<boolean> {
  const screen = useApp.getState().screen;
  if (screen === 'editor') {
    if (!(await closeBook())) {
      if (!(await confirmDialog({ title: 'O livro não pôde ser salvo', message: 'Há alterações que não foram gravadas. Sair mesmo assim pode perder as últimas mudanças.', confirmText: 'Sair sem salvar', danger: true }))) return false;
      await closeBook(true);
    }
    setHomeTab('livros');
    return true;
  }
  if (screen === 'plano') await closePlan();
  if (screen === 'nota') await closeNote();
  if (screen === 'quadro') await closeBoard();
  return true;
}

let switching = false;
async function guarded(run: () => Promise<void>) {
  if (switching) return;
  switching = true;
  try { await run(); } finally { switching = false; }
}

/** Vai à Início (a constelação): grava o documento ativo e deixa a aba aberta. */
export const goHome = () => guarded(async () => {
  if (activeDoc() && !(await parkActive())) return;
  setHomeTab('inicio');
});

/** Vai a uma área da Início (livros, campanhas): grava o documento ativo, que continua na sua aba. */
export const goArea = (area: HomeTab) => guarded(async () => {
  if (activeDoc() && !(await parkActive())) return;
  setHomeTab(area);
});

/** Ativa a aba de um documento: grava o atual e abre o da aba. Se ele não abrir (apagado, ilegível), a aba sai. */
export const activate = (doc: DocRef) => guarded(async () => {
  const cur = activeDoc();
  if (cur && same(cur, doc)) return;
  if (!(await parkActive())) return;
  if (doc.kind === 'livro') await openBook(doc.id);
  else if (doc.kind === 'nota') await openNote(doc.id);
  else if (doc.kind === 'quadro') await openBoard(doc.id);
  else await openPlan(doc.id);
  const now = activeDoc();
  if (!now || !same(now, doc)) drop(doc);
});

/** Fecha a aba: se for a ativa, grava antes e volta à Início. */
export const closeTab = (doc: DocRef) => guarded(async () => {
  const cur = activeDoc();
  if (cur && same(cur, doc) && !(await parkActive())) return;
  drop(doc);
});

/** Extensão desligada: fecha as abas daquele tipo (gravando a ativa antes). Os arquivos ficam no disco. */
export const closeKind = (kind: DocKind) => guarded(async () => {
  const cur = activeDoc();
  if (cur && cur.kind === kind && !(await parkActive())) return;
  useDocTabs.setState((st) => ({ tabs: st.tabs.filter((t) => t.kind !== kind) }));
});

/** Ctrl+Tab / Ctrl+Shift+Tab: próxima ou anterior, passando pela Início (a constelação). */
export function cycle(dir: 1 | -1) {
  const tabs = useDocTabs.getState().tabs; const cur = activeDoc();
  const i = cur ? tabs.findIndex((t) => same(t, cur)) + 1 : 0;
  const n = tabs.length + 1; const next = (i + dir + n) % n;
  if (next === i) return Promise.resolve();
  return next === 0 ? goHome() : activate(tabs[next - 1]);
}
