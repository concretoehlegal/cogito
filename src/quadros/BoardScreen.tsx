/*
 * Quadros (1.1-d): o quadro livre aberto — o quadro infinito do motor (src/core/board), a barra de ferramentas à
 * esquerda e o painel Notas à direita (arrastar ou clicar põe a nota no quadro como cartão ligado ao .md).
 * Cartão simples: texto no próprio quadro, escrito com dois cliques; "Transformar em nota" o leva às Memórias.
 */
import { useEffect, useMemo, useState } from 'react';
import { FileText, Frame, ImagePlus, Maximize, Minus, MousePointer2, Plus, Redo2, Search, SquarePen, StickyNote, Type, Undo2, X } from 'lucide-react';
import { api, errorText, type QuadroDoc, type QuadroNode } from '../api';
import { setPrefs, toast, useApp } from '../store';
import { Markdown } from '../core/Markdown';
import { PanelToggle, usePanelShortcut } from '../core/PanelToggle';
import { Board, createBoardController, type BoardSpec, type Tool } from '../core/board/Board';
import { promptDialog } from '../components/ui';
import { excerpt, findNote, searchNotes } from '../memorias/links';
import {
  addNoteCard, boardFileUrl, cardToNote, edit, goToNote, newNode, openNoteDoc, quadroBoard, redo, refreshNotes, renameBoard,
  select, undo, useBoardNotes, useQuadro, type QuadroType,
} from './state';
import './quadros.css';

/** Tipo de dado de uma nota arrastada do painel para o quadro. */
const NOTE_DRAG = 'application/x-cogito-nota';
const canvas = createBoardController();

function NoteCard({ n }: { n: QuadroNode }) {
  const note = useBoardNotes((s) => s.all.find((x) => x.id === n.note));
  if (!note) {
    return (
      <div className="qd-card qd-note missing">
        <span className="qd-note-head"><FileText size={14} /> Nota não encontrada</span>
        <p className="qd-excerpt">Foi excluída ou renomeada fora do COGITO. Restaurar a nota da Lixeira religa este cartão.</p>
      </div>
    );
  }
  return (
    <div className="qd-card qd-note" title="Dois cliques abrem a nota">
      <span className="qd-note-head"><FileText size={14} /> {note.title}</span>
      <p className="qd-excerpt">{note.tooBig ? 'Nota grande demais para mostrar aqui.' : excerpt(note.body, 320) || 'Nota vazia'}</p>
      {!!note.tags.length && <span className="qd-tags">{note.tags.slice(0, 4).map((t) => <span key={t}>#{t}</span>)}</span>}
    </div>
  );
}

function SimpleCard({ n, selected, onLink }: { n: QuadroNode; selected: boolean; onLink: (t: string) => void }) {
  const all = useBoardNotes((s) => s.all);
  return (
    <div className="qd-card">
      {n.body.trim()
        ? <Markdown body={n.body} className="md qd-md" linkClass="qd-link" exists={(t) => !!findNote(all, t)} onLink={onLink} />
        : <p className="qd-empty">{selected ? 'Dois cliques para escrever.' : 'Cartão vazio'}</p>}
    </div>
  );
}

function NodeView({ n, boardId, selected, onLink }: { n: QuadroNode; boardId: string; selected: boolean; onLink: (t: string) => void }) {
  if (n.type === 'moldura') return <div className="pn-frame-label">{n.title || 'Moldura'}</div>;
  if (n.type === 'imagem') {
    return (
      <div className="qd-image">
        {n.image ? <img src={boardFileUrl(boardId, n.image)} alt="" draggable={false} /> : <span className="qd-empty">Sem imagem</span>}
      </div>
    );
  }
  if (n.type === 'memoria') return <NoteCard n={n} />;
  return <SimpleCard n={n} selected={selected} onLink={onLink} />;
}

/** Nome do quadro no alto: muda ao sair do campo ou com Enter; Esc desfaz. */
function BoardName({ doc }: { doc: QuadroDoc }) {
  const [v, setV] = useState(doc.name);
  useEffect(() => setV(doc.name), [doc.id, doc.name]);
  const commit = async () => { if (v.trim() !== doc.name && !(await renameBoard(v))) setV(useQuadro.getState().doc?.name ?? v); };
  return (
    <input
      className="qd-name" value={v} aria-label="Nome do quadro" spellCheck={false} onChange={(e) => setV(e.target.value)} onBlur={() => { void commit(); }}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') { setV(doc.name); requestAnimationFrame(() => (e.target as HTMLInputElement).blur()); } }}
    />
  );
}

/** Painel Notas: o que está selecionado (abrir, transformar em nota) e a lista de notas para pôr no quadro. */
function NotesPanel({ doc }: { doc: QuadroDoc }) {
  const all = useBoardNotes((s) => s.all);
  const sel = useQuadro((s) => s.sel);
  const [q, setQ] = useState('');
  const onBoard = useMemo(() => new Set(doc.nodes.map((n) => n.note).filter(Boolean)), [doc.nodes]);
  const shown = useMemo(() => searchNotes(all, q).sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')), [all, q]);
  const one = sel.length === 1 ? doc.nodes.find((n) => n.id === sel[0]) : undefined;
  useEffect(() => { const f = () => { void refreshNotes(); }; window.addEventListener('focus', f); return () => window.removeEventListener('focus', f); }, []);
  return (
    <aside className="qd-panel" aria-label="Notas">
      {one?.type === 'nota' && (
        <div className="qd-sel">
          <strong>Cartão</strong>
          <p className="muted">O texto fica só neste quadro. Transforme em nota para guardá-lo nas Memórias.</p>
          <button type="button" className="btn" onClick={() => { void cardToNote(one.id); }}><FileText size={14} /> Transformar em nota</button>
        </div>
      )}
      {one?.type === 'memoria' && one.note && all.some((x) => x.id === one.note) && (
        <div className="qd-sel">
          <strong>Cartão de nota</strong>
          <p className="muted">O texto fica na nota das Memórias; o cartão mostra o começo dele.</p>
          <button type="button" className="btn" onClick={() => openNoteDoc(one.note!)}><FileText size={14} /> Abrir nota</button>
        </div>
      )}
      <h4>Notas <small>{all.length}</small></h4>
      <label className="qd-search">
        <Search size={14} />
        <input value={q} placeholder="Buscar nas notas" aria-label="Buscar nas notas" onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setQ(''); }} />
        {q && <button type="button" className="icon-btn" aria-label="Limpar busca" onClick={() => setQ('')}><X size={13} /></button>}
      </label>
      <p className="muted qd-hint">Arraste uma nota para o quadro ou clique para pôr no centro.</p>
      <ul className="qd-notes">
        {shown.map((n) => (
          <li key={n.id}>
            <button
              type="button" className={`qd-note-item${onBoard.has(n.id) ? ' on' : ''}`} draggable data-id={n.id}
              title={onBoard.has(n.id) ? 'Já está neste quadro (clique para pôr outro cartão)' : 'Pôr no quadro'}
              onDragStart={(e) => { e.dataTransfer.setData(NOTE_DRAG, n.id); e.dataTransfer.effectAllowed = 'copy'; }}
              onClick={() => addNoteCard(n.id, canvas.centerWorld())}
            >
              <FileText size={13} /> <span>{n.title}</span>{onBoard.has(n.id) && <small>no quadro</small>}
            </button>
          </li>
        ))}
      </ul>
      {!all.length && <p className="muted">Ainda não há notas. Crie uma nas Memórias ou transforme um cartão em nota.</p>}
      {!!all.length && !shown.length && <p className="muted">Nenhuma nota com “{q}”.</p>}
    </aside>
  );
}

export function BoardScreen() {
  const doc = useQuadro((s) => s.doc);
  const canUndo = useQuadro((s) => s.past.length > 0);
  const canRedo = useQuadro((s) => s.future.length > 0);
  const [tool, setTool] = useState<Tool>('mover');
  const [zoom, setZoom] = useState(100);
  const open = useApp((s) => s.prefs.boardPanelOpen !== false);
  const toggle = () => setPrefs({ boardPanelOpen: !(useApp.getState().prefs.boardPanelOpen !== false) });
  usePanelShortcut(toggle);

  const addAtCenter = (type: QuadroType) => {
    const c = canvas.centerWorld(); const n = newNode(type, c.x, c.y);
    edit((d) => { d.nodes.push(n); }); select([n.id]);
    if (type === 'nota') canvas.editText(n.id);
  };
  const addImages = async () => {
    const d = useQuadro.getState().doc; if (!d) return;
    try {
      const imgs = await api.boardsPickImages(d.id);
      const c = canvas.centerWorld();
      const made = imgs.map((im, i) => newNode('imagem', c.x + i * 40, c.y + i * 40, { image: im.file }));
      if (made.length) { edit((x) => { x.nodes.push(...made); }); select(made.map((m) => m.id)); }
    } catch (e) { toast(errorText(e), 'error'); }
  };

  // O zoom mostrado na barra acompanha o do quadro.
  useEffect(() => { const t = window.setInterval(() => setZoom(Math.round(canvas.zoom() * 100)), 300); return () => window.clearInterval(t); }, []);

  // Atalhos do quadro (os mesmos do Planejador).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      if (document.querySelector('.modal')) return;
      const mod = e.ctrlKey || e.metaKey; const k = e.key.toLowerCase();
      const s = useQuadro.getState(); if (!s.doc) return;
      if (mod && k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); redo(); return; }
      if (mod && k === 'a') { e.preventDefault(); select(s.doc.nodes.map((n) => n.id)); return; }
      if (mod && k === 'd' && s.sel.length) {
        e.preventDefault();
        const copies = s.doc.nodes.filter((n) => s.sel.includes(n.id)).map((n) => ({ ...structuredClone(n), id: newNode('nota', 0, 0).id, x: n.x + 30, y: n.y + 30 }));
        edit((d) => { d.nodes.push(...copies); }); select(copies.map((c) => c.id)); return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (s.selLink) { const id = s.selLink; edit((d) => { d.links = d.links.filter((l) => l.id !== id); }); select([]); return; }
        if (s.sel.length) { const ids = s.sel; edit((d) => { d.nodes = d.nodes.filter((n) => !ids.includes(n.id)); d.links = d.links.filter((l) => !ids.includes(l.from) && !ids.includes(l.to)); }); select([]); }
        return;
      }
      if (!mod && !e.altKey) {
        if (k === 'v') { setTool('mover'); return; }
        if (k === 't') { setTool('texto'); return; }
        if (k === 'b') { setTool('caixa'); return; }
        const step = e.shiftKey ? 10 : 1;
        const nud = e.key === 'ArrowLeft' ? [-step, 0] : e.key === 'ArrowRight' ? [step, 0] : e.key === 'ArrowUp' ? [0, -step] : e.key === 'ArrowDown' ? [0, step] : null;
        if (nud && s.sel.length) { e.preventDefault(); const ids = s.sel; edit((d) => { for (const m of d.nodes) if (ids.includes(m.id)) { m.x += nud[0]; m.y += nud[1]; } }, { key: `nudge:${ids.join()}` }); return; }
      }
      if (e.key === 'Escape') { setTool('mover'); select([]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!doc) return null;
  const spec: BoardSpec<QuadroNode> = {
    newNode: (type, x, y, extra) => newNode(type, x, y, extra as Partial<QuadroNode>),
    renderNode: (n, ctx) => <NodeView n={n} boardId={doc.id} selected={ctx.selected} onLink={ctx.onLink} />,
    editInline: (n) => n.type === 'nota',
    onLink: (t) => { void goToNote(t); },
    onOpen: (n) => {
      if (n.type === 'memoria' && n.note && useBoardNotes.getState().all.some((x) => x.id === n.note)) { openNoteDoc(n.note); return; }
      if (n.type === 'moldura') {
        void promptDialog({ title: 'Nome da moldura', label: 'Nome', value: n.title, confirmText: 'Renomear' }).then((t) => {
          if (t != null) edit((d) => { const m = d.nodes.find((x) => x.id === n.id); if (m) m.title = t.trim().slice(0, 120); });
        });
      }
    },
    putImage: (file, bytes) => api.boardsPutFile(doc.id, file.name || 'imagem.png', bytes),
    drop: { type: NOTE_DRAG, put: (id, at) => addNoteCard(id, at) },
    empty: (
      <div className="pc-empty qd-empty-board">
        <StickyNote size={44} strokeWidth={1.3} />
        <strong>Quadro vazio</strong>
        <span>Dois cliques no quadro criam um cartão. Arraste notas do painel à direita, ou imagens do computador, direto para cá.</span>
      </div>
    ),
  };
  return (
    <div className={`qd-screen${open ? ' with-panel' : ''}`}>
      <header className="qd-top">
        <BoardName doc={doc} />
        <span className="grow" />
        <button type="button" className="icon-btn" title="Desfazer (Ctrl+Z)" aria-label="Desfazer" disabled={!canUndo} onClick={undo}><Undo2 size={16} /></button>
        <button type="button" className="icon-btn" title="Refazer (Ctrl+Y)" aria-label="Refazer" disabled={!canRedo} onClick={redo}><Redo2 size={16} /></button>
        <PanelToggle open={open} onToggle={toggle} label="Notas" />
      </header>
      <nav className="qd-tools" aria-label="Criar no quadro">
        <div role="radiogroup" aria-label="Ferramentas" className="qd-toolset">
          <button type="button" className={`qd-tool${tool === 'mover' ? ' on' : ''}`} title="Mover (V) — arraste para mover; Shift alinha com as guias; setas empurram" onClick={() => setTool('mover')}><MousePointer2 size={18} /><span>Mover</span></button>
          <button type="button" className={`qd-tool${tool === 'texto' ? ' on' : ''}`} title="Texto (T) — clique no quadro e escreva" onClick={() => setTool('texto')}><Type size={18} /><span>Texto</span></button>
          <button type="button" className={`qd-tool${tool === 'caixa' ? ' on' : ''}`} title="Caixa de texto (B) — arraste no quadro para desenhar" onClick={() => setTool('caixa')}><SquarePen size={18} /><span>Caixa</span></button>
        </div>
        <span className="qd-sep" />
        <button type="button" className="qd-tool" title="Cartão novo no centro (ou dois cliques no quadro)" onClick={() => addAtCenter('nota')}><StickyNote size={18} /><span>Cartão</span></button>
        <button type="button" className="qd-tool" title="Moldura nova no centro: o que fica dentro dela anda junto" onClick={() => addAtCenter('moldura')}><Frame size={18} /><span>Moldura</span></button>
        <button type="button" className="qd-tool" title="Imagens do computador" onClick={() => { void addImages(); }}><ImagePlus size={18} /><span>Imagem</span></button>
        <span className="grow" />
        <button type="button" className="qd-tool small" title="Afastar" aria-label="Afastar" onClick={() => canvas.zoomBy(1 / 1.25)}><Minus size={15} /></button>
        <span className="qd-zoom">{zoom}%</span>
        <button type="button" className="qd-tool small" title="Aproximar" aria-label="Aproximar" onClick={() => canvas.zoomBy(1.25)}><Plus size={15} /></button>
        <button type="button" className="qd-tool small" title="Enquadrar tudo" aria-label="Enquadrar tudo" onClick={() => canvas.fit()}><Maximize size={15} /></button>
      </nav>
      <main className="qd-main">
        <Board doc={doc} store={quadroBoard} controller={canvas} spec={spec} search="" textLinks={false} tool={tool} onToolDone={() => setTool('mover')} />
      </main>
      {open && <NotesPanel doc={doc} />}
    </div>
  );
}
