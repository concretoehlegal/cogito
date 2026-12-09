/*
 * Ponte para os Quadros (1.1-d): o código dos quadros livres fica num pacote separado, carregado ao abrir um quadro ou
 * a lista deles. O resto do app vê só isto: o quadro aberto (id, nome, gravação) e as funções de abrir, fechar e gravar.
 */
import { create } from 'zustand';
import type { SaveState } from './core/board/store';

export interface BoardDocInfo { id: string | null; name: string; save: SaveState; savedAt: number }

/** Quadro aberto agora (resumo, para abas, atalhos e barra de status). */
export const useBoardDoc = create<BoardDocInfo>(() => ({ id: null, name: '', save: 'saved', savedAt: 0 }));

type BoardsState = typeof import('./quadros/state');
let loading: Promise<BoardsState> | null = null;
let opener: (doc: { kind: 'nota'; id: string }) => void = () => {};

/** Carrega o pacote (uma vez) e passa a espelhar o quadro aberto em useBoardDoc. */
export function loadBoards(): Promise<BoardsState> {
  loading ??= import('./quadros/state').then((m) => {
    const mirror = (s: ReturnType<typeof m.useQuadro.getState>) => {
      const cur = useBoardDoc.getState();
      const next = { id: s.doc?.id ?? null, name: s.doc?.name ?? '', save: s.save, savedAt: s.savedAt };
      if (cur.id !== next.id || cur.name !== next.name || cur.save !== next.save || cur.savedAt !== next.savedAt) useBoardDoc.setState(next);
    };
    mirror(m.useQuadro.getState());
    m.useQuadro.subscribe(mirror);
    m.setDocOpener((d) => opener(d));
    return m;
  });
  return loading;
}

/** Como abrir uma nota a partir de um quadro (a composição do app troca de aba, gravando o quadro antes). */
export const setBoardDocOpener = (fn: typeof opener) => { opener = fn; };
export async function openBoard(id: string) { await (await loadBoards()).openBoard(id); }
/** Fecha o quadro aberto (gravando antes). Sem o pacote carregado, não há quadro aberto. */
export async function closeBoard() { if (loading) await (await loading).closeBoard(); }
/** Grava o que estiver pendente no quadro aberto. */
export async function flushBoard() { if (loading) await (await loading).flushBoard(); }
