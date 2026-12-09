/*
 * Quadros (1.1-d): o quadro livre aberto. Usa o estado do motor de quadro (src/core/board/store.ts): desfazer, seleção
 * e gravação automática em <dados>/Quadros/quadro-<id>/quadro.json.
 * Peças: as do motor (Texto, Caixa de texto, Moldura, Imagem), o cartão simples (`nota`, texto guardado no quadro) e o
 * cartão de nota (`memoria`), que guarda só o id da nota das Memórias (ADR-021, detalhes da 1.1-d).
 */
import { create } from 'zustand';
import { api, errorText, type NoteEntry, type QuadroDoc, type QuadroNode } from '../api';
import { toast, useApp } from '../store';
import { refreshObjects } from '../core/objects';
import { createBoardStore } from '../core/board/store';
import { uid } from '../core/board/model';
import { findNote } from '../memorias/links';

export type QuadroType = 'texto' | 'caixa' | 'nota' | 'imagem' | 'moldura' | 'memoria';

const board = createBoardStore<QuadroDoc>({
  save: (b) => api.boardsSave(b),
  snapshot: (b) => ({ nodes: b.nodes, links: b.links }),
  onSaveError: (e) => toast(`Não foi possível salvar o quadro: ${errorText(e)}`, 'error'),
});
/** Quadro aberto (para o motor de quadro) e o seu estado (o documento fica em `doc`). */
export const quadroBoard = board;
export const useQuadro = board.use;
export const { edit, undo, redo, select } = board;
/** Grava o que estiver pendente (ao sair do quadro ou fechar o app). */
export const flushBoard = board.flush;

/** Todas as notas das Memórias (nome e começo do texto dos cartões de nota; painel Notas). */
export const useBoardNotes = create<{ all: NoteEntry[] }>(() => ({ all: [] }));
export const refreshNotes = () => api.notesList().then((all) => useBoardNotes.setState({ all }), () => {});

/** Abre uma nota na aba dela (quem compõe o app diz como: grava o quadro antes e troca de aba). */
let openDoc: (doc: { kind: 'nota'; id: string }) => void = () => {};
export const setDocOpener = (fn: typeof openDoc) => { openDoc = fn; };
export const openNoteDoc = (id: string) => openDoc({ kind: 'nota', id });

export const boardFileUrl = (boardId: string, name: string) => `cogito://app/__quadro/${boardId}/${encodeURIComponent(name)}`;

const SIZE: Record<QuadroType, [number, number]> = { texto: [260, 48], caixa: [280, 140], nota: [260, 170], imagem: [320, 230], moldura: [640, 420], memoria: [280, 170] };
/** Peça nova centrada em (x, y). */
export function newNode(type: QuadroType, x: number, y: number, extra: Partial<QuadroNode> = {}): QuadroNode {
  const [w, h] = SIZE[type];
  return { id: uid('n'), type, x: Math.round(x - w / 2), y: Math.round(y - h / 2), w, h, title: type === 'moldura' ? 'Nova moldura' : '', body: '', image: null, ...extra };
}

export async function openBoard(id: string) {
  try {
    const b = await api.boardsLoad(id);
    board.load(b, b.updatedAt);
    useApp.setState({ screen: 'quadro' });
    void refreshNotes();
  } catch (e) { toast(errorText(e), 'error'); }
}
export async function closeBoard() {
  await flushBoard();
  board.clear();
  useApp.setState({ screen: 'home', homeTab: 'quadros' });
}

/** Renomeia o quadro aberto (grava antes o que estiver pendente). */
export async function renameBoard(name: string): Promise<boolean> {
  const doc = board.use.getState().doc; const t = name.trim();
  if (!doc || !t || t === doc.name) return false;
  try {
    await flushBoard();
    const m = await api.boardsRename(doc.id, t);
    board.use.setState((s) => (s.doc ? { doc: { ...s.doc, name: m.name } } : s));
    void refreshObjects();
    return true;
  } catch (e) { toast(errorText(e), 'error'); return false; }
}

/** Põe um cartão de nota no quadro, centrado em (x, y). */
export function addNoteCard(noteId: string, at: { x: number; y: number }) {
  const n = newNode('memoria', at.x, at.y, { note: noteId });
  edit((d) => { d.nodes.push(n); }); select([n.id]);
}

/** Nome de nota a partir do texto de um cartão: a primeira linha, sem marcas de Markdown nem caracteres proibidos. */
export function titleFromCard(body: string): string {
  const line = body.split('\n').map((l) => l.trim()).find(Boolean) ?? '';
  const t = line.replace(/^(#{1,6}\s+|[-*+]\s+(\[[ xX]\]\s+)?|>\s*|\d+[.)]\s+)/, '').replace(/\*\*|__|[*_`~]/g, '')
    .replace(/[<>:"/\\|?*[\]#^]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80).replace(/[. ]+$/, '').replace(/^\.+/, '');
  return t || 'Cartão do quadro';
}

/** "Transformar em nota": cria o .md nas Memórias com o texto do cartão e troca o cartão por um cartão ligado a ela. */
export async function cardToNote(nodeId: string) {
  const n = board.use.getState().doc?.nodes.find((x) => x.id === nodeId);
  if (!n || n.type !== 'nota') return;
  try {
    let made: { id: string; title: string };
    try { made = await api.notesCreate(titleFromCard(n.body)); } catch { made = await api.notesCreate('Cartão do quadro'); }
    if (n.body) await api.notesSave(made.id, { body: n.body });
    edit((d) => { const m = d.nodes.find((x) => x.id === nodeId); if (m) { m.type = 'memoria'; m.note = made.id; m.body = ''; m.title = ''; } });
    void refreshNotes(); void refreshObjects();
    toast(`Nota criada nas Memórias: ${made.title}.`, 'ok');
  } catch (e) { toast(`Não foi possível criar a nota: ${errorText(e)}`, 'error'); }
}

/** [[Nome]] num cartão: abre a nota das Memórias com esse nome; se não existir, cria e abre. */
export async function goToNote(title: string) {
  const found = findNote(useBoardNotes.getState().all, title);
  if (found) { openNoteDoc(found.id); return; }
  try {
    const made = await api.notesCreate(title);
    toast(`“${made.title}” ainda não existia: criei a nota.`, 'info');
    void refreshObjects();
    openNoteDoc(made.id);
  } catch (e) { toast(`Não foi possível criar “${title}”: ${errorText(e)}`, 'error'); }
}
