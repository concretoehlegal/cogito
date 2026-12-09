/*
 * Estado de um quadro aberto (motor de quadro, 1.1-b): edição com desfazer/refazer, seleção e gravação automática no
 * disco, uma de cada vez e na ordem. Cada tipo de quadro cria o seu (`createBoardStore`) dizendo como gravar e o que
 * entra no desfazer; o resto é igual para todos.
 */
import { create } from 'zustand';
import { produce } from 'immer';
import type { BoardDoc } from './model.ts';

export type SaveState = 'saved' | 'pending' | 'saving' | 'error';

export interface BoardState<D extends BoardDoc> {
  doc: D | null;
  sel: string[];               // peças selecionadas
  selLink: string | null;      // ligação selecionada
  past: Partial<D>[]; future: Partial<D>[];
  save: SaveState; savedAt: number;
  coalesce: string | null;     // agrupa digitação seguida num passo só do desfazer
}

export interface BoardStoreOptions<D extends BoardDoc> {
  /** Grava o documento no disco. */
  save: (doc: D) => Promise<{ savedAt: number }>;
  /** O que volta com o desfazer (peças e ligações sempre; o resto, cada quadro escolhe). A visão nunca entra. */
  snapshot: (doc: D) => Partial<D>;
  /** Avisa que a gravação falhou (o estado vira 'error'). */
  onSaveError: (e: unknown) => void;
  /** Tamanho do histórico do desfazer. */
  history?: number;
}

export function createBoardStore<D extends BoardDoc>(opts: BoardStoreOptions<D>) {
  const HISTORY = opts.history ?? 150;
  const empty = (): BoardState<D> => ({ doc: null, sel: [], selLink: null, past: [], future: [], save: 'saved', savedAt: 0, coalesce: null });
  const use = create<BoardState<D>>(empty);
  let timer: ReturnType<typeof setTimeout> | 0 = 0;
  let due = 0;
  let inflight: Promise<void> | null = null;

  async function writeNow() {
    if (timer) clearTimeout(timer);
    timer = 0; due = 0;
    const { doc } = use.getState();
    if (!doc) return;
    use.setState({ save: 'saving' });
    try {
      const r = await opts.save(doc);
      if (use.getState().doc === doc) use.setState({ save: 'saved', savedAt: r.savedAt });
      else use.setState({ save: 'pending' });
    } catch (e) {
      use.setState({ save: 'error' });
      opts.onSaveError(e);
    }
  }
  function schedule(ms = 700) {
    use.setState({ save: 'pending' });
    const at = Date.now() + ms;
    if (timer && due <= at) return; // já há um salvamento marcado mais cedo: não empurra para depois
    if (timer) clearTimeout(timer);
    due = at;
    // Uma gravação de cada vez: a nova espera a anterior terminar, para uma versão velha nunca chegar depois ao disco.
    timer = setTimeout(() => {
      timer = 0;
      const p: Promise<void> = (inflight ?? Promise.resolve()).then(writeNow).finally(() => { if (inflight === p) inflight = null; });
      inflight = p;
    }, ms);
  }
  /** Grava o que estiver pendente (ao sair do quadro ou fechar o app). */
  async function flush() {
    if (inflight) await inflight;
    if (timer || use.getState().save === 'pending') await writeNow();
  }

  /**
   * Altera o quadro. `key` agrupa alterações seguidas (por exemplo, digitar num campo) num único passo do desfazer;
   * `history: false` para mudanças que não devem ser desfeitas (como a posição da visão).
   */
  function edit(fn: (d: D) => void, o: { key?: string; history?: boolean } = {}) {
    const s = use.getState();
    if (!s.doc) return;
    const next = produce(s.doc, fn) as D;
    if (next === s.doc) return;
    const record = o.history !== false && !(o.key && o.key === s.coalesce);
    use.setState({
      doc: next,
      past: record ? [...s.past, opts.snapshot(s.doc)].slice(-HISTORY) : s.past,
      future: o.history === false ? s.future : [],
      coalesce: o.history === false ? s.coalesce : o.key ?? null,
    });
    schedule(o.history === false ? 1500 : 700);
  }
  function undo() {
    const s = use.getState();
    if (!s.doc || !s.past.length) return;
    const prev = s.past[s.past.length - 1];
    const nodes = prev.nodes ?? s.doc.nodes;
    use.setState({ doc: { ...s.doc, ...prev }, past: s.past.slice(0, -1), future: [opts.snapshot(s.doc), ...s.future].slice(0, HISTORY), coalesce: null, sel: s.sel.filter((id) => nodes.some((n) => n.id === id)) });
    schedule();
  }
  function redo() {
    const s = use.getState();
    if (!s.doc || !s.future.length) return;
    const nxt = s.future[0];
    use.setState({ doc: { ...s.doc, ...nxt }, past: [...s.past, opts.snapshot(s.doc)].slice(-HISTORY), future: s.future.slice(1), coalesce: null });
    schedule();
  }
  const select = (ids: string[], link: string | null = null) => use.setState({ sel: ids, selLink: link, coalesce: null });

  /** Abre um documento (já normalizado), sem histórico. */
  const load = (doc: D, savedAt: number) => use.setState({ ...empty(), doc, savedAt });
  /** Fecha o documento (grave antes com `flush`). */
  const clear = () => use.setState({ doc: null, sel: [], selLink: null, past: [], future: [] });

  return { use, edit, undo, redo, select, flush, load, clear };
}
export type BoardStore<D extends BoardDoc> = ReturnType<typeof createBoardStore<D>>;
