/*
 * Quadro infinito (motor de quadro, 1.1-b; no espírito do Miro e do Obsidian Canvas).
 * Rolagem move a visão; Ctrl + rolagem (ou pinça) aproxima; arrastar no fundo faz o laço de seleção;
 * botão do meio, direito ou Espaço + arrastar move a visão. Peças se movem, mudam de tamanho e se ligam
 * arrastando a bolinha da borda até outra peça. Molduras levam junto o que está dentro delas.
 *
 * O motor conhece só as peças básicas de todo quadro: `texto` (cresce com o conteúdo e some se ficar vazio),
 * `caixa` (caixa de texto), `moldura`, `nota` e `imagem`. Como cada peça aparece, o que abre com dois cliques e onde
 * ficam as imagens, quem usa o quadro diz em `BoardSpec`.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPE, type ReactNode } from 'react';
import { errorText } from '../../api';
import { toast } from '../../store';
import { snapGuides, type Guide } from '../../lib/guides';
import { center, edgePoint, findByTitle, fitView, inside, linksIn, matches, uid, type BoardDoc, type BoardNode, type Box } from './model';
import { SIDES, capPath, dashArray, linkGeom, nearestSide, newLinkStyle, styleOf, type Side } from './links';
import type { BoardStore } from './store';
import './board.css';

export type Tool = 'mover' | 'texto' | 'caixa';
/** Peças que o próprio motor cria: com as ferramentas, com dois cliques no fundo e ao soltar imagens. */
export type BasicType = 'texto' | 'caixa' | 'nota' | 'imagem';

/** Controle do quadro usado pela barra de ferramentas e pelos painéis (centralizar, enquadrar, criar no centro). */
export interface BoardController {
  focus: (id: string) => void;
  fit: () => void;
  zoomBy: (f: number) => void;
  centerWorld: () => { x: number; y: number };
  zoom: () => number;
  /** Abre a escrita direto no quadro de um Texto ou Caixa de texto. */
  editText: (id: string) => void;
}
export const createBoardController = (): BoardController => ({
  focus: () => {}, fit: () => {}, zoomBy: () => {}, centerWorld: () => ({ x: 0, y: 0 }), zoom: () => 1, editText: () => {},
});

export interface BoardSpec<N extends BoardNode> {
  /** Peça nova de um tipo básico, centrada em (x, y). */
  newNode: (type: BasicType, x: number, y: number, extra?: Omit<Partial<BoardNode>, 'type'>) => N;
  /** Como a peça aparece (o motor cuida da posição, seleção, alças e ligações). `n.w` já vem com a largura ao vivo. */
  renderNode: (n: N, ctx: { selected: boolean; dim: boolean; onLink: (title: string) => void }) => ReactNode;
  /** Proporção fixa (altura / largura) de peças que só mudam de tamanho juntas, como cartas; null nas outras. */
  ratio?: (n: N) => number | null;
  /** Dois cliques numa peça que não é de texto. */
  onOpen?: (n: N) => void;
  /** Guarda uma imagem solta ou colada no quadro e devolve o nome do arquivo. */
  putImage?: (file: File, bytes: Uint8Array) => Promise<string>;
  /** O que aparece com o quadro vazio. */
  empty?: ReactNode;
  /** Clique num [[link]] de uma peça. Sem isto, o motor vai à peça com esse nome (ou cria uma nota com ele). */
  onLink?: (title: string) => void;
  /** Peças (além de Texto e Caixa de texto) cujo texto se escreve direto no quadro, com dois cliques. */
  editInline?: (n: N) => boolean;
  /** Algo arrastado de fora do quadro (de um painel): o tipo de dado aceito e o que fazer com ele onde foi solto. */
  drop?: { type: string; put: (data: string, at: { x: number; y: number }) => void };
}

const BRAND = '#b8ff2c';
const isText = (t: string) => t === 'texto' || t === 'caixa';
type Drag = { ids: string[]; dx: number; dy: number } | null;
type Resize = { id: string; w: number; h: number } | null;
type Wire = { from: string; side: Side; x: number; y: number } | null;

const fontStyle = (n: BoardNode): CSSProperties => {
  const f = n.font ?? {};
  return { fontSize: f.size ?? (n.type === 'texto' ? 26 : 16), textAlign: f.align ?? 'left', fontWeight: f.bold ? 700 : n.type === 'texto' ? 600 : 400, fontStyle: f.italic ? 'italic' : 'normal' };
};

/** Texto e Caixa de texto como aparecem no quadro (fora da escrita). */
export function TextView({ n }: { n: BoardNode }) {
  return (
    <div className={n.type === 'texto' ? 'pn-text' : 'pn-tbox'} style={fontStyle(n)}>
      {n.body || <span className="pn-text-empty">{n.type === 'texto' ? 'Texto' : 'Caixa de texto'}</span>}
    </div>
  );
}

/** Escrever direto no quadro (Texto e Caixa de texto). Texto vazio é apagado ao sair. */
function InlineText<D extends BoardDoc>({ n, store, onDone }: { n: BoardNode; store: BoardStore<D>; onDone: () => void }) {
  const box = isText(n.type) ? (n.type === 'texto' ? 'pn-text' : 'pn-tbox') : 'pn-cardtext';
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const go = () => { const t = ref.current; if (t && document.activeElement !== t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } };
    go(); const r = requestAnimationFrame(go); return () => cancelAnimationFrame(r);
  }, []);
  const finish = () => {
    const m = store.use.getState().doc?.nodes.find((x) => x.id === n.id);
    if (m && m.type === 'texto' && !m.body.trim()) { store.edit((d) => { d.nodes = d.nodes.filter((x) => x.id !== n.id); d.links = d.links.filter((l) => l.from !== n.id && l.to !== n.id); }); store.select([]); }
    onDone();
  };
  const fit = (t: HTMLTextAreaElement | null) => { if (t && n.type === 'texto') { t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; } };
  useLayoutEffect(() => fit(ref.current));
  return (
    <textarea
      ref={ref} className={`pn-inline ${box}`} value={n.body} placeholder={n.type === 'texto' ? 'Escreva…' : n.type === 'caixa' ? 'Escreva na caixa…' : 'Escreva no cartão…'}
      style={isText(n.type) ? fontStyle(n) : undefined}
      onChange={(e) => { const v = e.target.value.slice(0, 5000); store.edit((d) => { const m = d.nodes.find((x) => x.id === n.id); if (m) m.body = v; }, { key: `${n.id}:body` }); fit(e.target); }}
      onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => { if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }}
      onBlur={finish}
    />
  );
}

export function Board<N extends BoardNode, D extends BoardDoc<N>>({ doc, store, controller, spec, search, textLinks, tool = 'mover', onToolDone }: {
  doc: D; store: BoardStore<D>; controller: BoardController; spec: BoardSpec<N>;
  search: string; textLinks: boolean; tool?: Tool; onToolDone?: () => void;
}) {
  const { edit, select } = store;
  const host = useRef<HTMLDivElement>(null);
  const sel = store.use((s) => s.sel);
  const selLink = store.use((s) => s.selLink);
  const [view, setView] = useState(doc.view ?? { x: 0, y: 0, zoom: 1 });
  const viewRef = useRef(view); viewRef.current = view;
  const [drag, setDrag] = useState<Drag>(null);
  const [resize, setResize] = useState<Resize>(null);
  const [wire, setWire] = useState<Wire>(null);
  const [box, setBox] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const space = useRef(false);
  const nodes = doc.nodes;
  const ratio = (n: N) => spec.ratio?.(n) ?? null;

  // A visão vai para o arquivo sem entrar no desfazer.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const v = viewRef.current; const p = store.use.getState().doc;
      if (p && (p.view.x !== v.x || p.view.y !== v.y || p.view.zoom !== v.zoom)) edit((d) => { d.view = { x: Math.round(v.x), y: Math.round(v.y), zoom: Math.round(v.zoom * 1000) / 1000 }; }, { history: false });
    }, 500);
    return () => window.clearTimeout(t);
  }, [view]);

  const toWorld = useCallback((cx: number, cy: number) => {
    const r = host.current!.getBoundingClientRect(); const v = viewRef.current;
    return { x: (cx - r.left - v.x) / v.zoom, y: (cy - r.top - v.y) / v.zoom };
  }, []);
  const zoomAt = useCallback((cx: number, cy: number, factor: number) => {
    const r = host.current!.getBoundingClientRect(); const v = viewRef.current;
    const zoom = Math.min(3, Math.max(0.1, v.zoom * factor));
    const px = cx - r.left; const py = cy - r.top;
    setView({ zoom, x: px - ((px - v.x) / v.zoom) * zoom, y: py - ((py - v.y) / v.zoom) * zoom });
  }, []);

  // Controle externo.
  useEffect(() => {
    controller.zoom = () => viewRef.current.zoom;
    controller.zoomBy = (f) => { const r = host.current?.getBoundingClientRect(); if (r) zoomAt(r.left + r.width / 2, r.top + r.height / 2, f); };
    controller.fit = () => { const r = host.current?.getBoundingClientRect(); const p = store.use.getState().doc; if (r && p) setView(fitView(p.nodes, r.width, r.height)); };
    controller.centerWorld = () => { const r = host.current?.getBoundingClientRect(); const v = viewRef.current; return r ? { x: (r.width / 2 - v.x) / v.zoom, y: (r.height / 2 - v.y) / v.zoom } : { x: 0, y: 0 }; };
    controller.focus = (id) => {
      const p = store.use.getState().doc; const n = p?.nodes.find((x) => x.id === id); const r = host.current?.getBoundingClientRect();
      if (!n || !r) return;
      const zoom = Math.max(viewRef.current.zoom, 0.8);
      setView({ zoom, x: r.width / 2 - (n.x + n.w / 2) * zoom, y: r.height / 2 - (n.y + n.h / 2) * zoom });
      select([id]);
    };
    controller.editText = (id) => setEditing(id);
  }, [zoomAt, controller, store, select]);

  // Rolagem: move; Ctrl + rolagem: zoom. Espaço segurado: arrastar move a visão.
  useEffect(() => {
    const el = host.current; if (!el) return undefined;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as Element).closest('.pn-scroll')) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0018));
      else setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
    };
    const typing = (e: KeyboardEvent) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '');
    const kd = (e: KeyboardEvent) => { if (e.code === 'Space' && !typing(e)) { space.current = true; el.classList.add('space'); } };
    const ku = (e: KeyboardEvent) => { if (e.code === 'Space') { space.current = false; el.classList.remove('space'); } };
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    return () => { el.removeEventListener('wheel', onWheel); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [zoomAt]);

  const follow = (move: (e: PointerEvent) => void, up: (e: PointerEvent) => void) => {
    const u = (e: PointerEvent) => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', u); up(e); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', u);
  };

  /** Texto e Caixa de texto: o clique cria (também em cima de uma peça). */
  const startTool = (e: RPE): boolean => {
    if (tool === 'mover' || e.button !== 0) return false;
    e.stopPropagation();
    if (tool === 'texto') {
      e.preventDefault(); // o clique não devolve o foco ao fundo (senão o texto novo perde o foco e some)
      const p = toWorld(e.clientX, e.clientY);
      const n = spec.newNode('texto', p.x, p.y); n.x = Math.round(p.x); n.y = Math.round(p.y - 18);
      edit((d) => { d.nodes.push(n); }); select([n.id]); setEditing(n.id); onToolDone?.();
      return true;
    }
    if (tool === 'caixa') {
      const a0 = toWorld(e.clientX, e.clientY); let cur = { x0: a0.x, y0: a0.y, x1: a0.x, y1: a0.y };
      follow((ev) => { const b = toWorld(ev.clientX, ev.clientY); cur = { ...cur, x1: b.x, y1: b.y }; setBox(cur); }, () => {
        setBox(null);
        const n = spec.newNode('caixa', 0, 0);
        let w = Math.abs(cur.x1 - cur.x0); let h = Math.abs(cur.y1 - cur.y0);
        const small = w < 40 || h < 30; if (small) { w = n.w; h = n.h; }
        n.w = Math.round(w); n.h = Math.round(h);
        n.x = Math.round(small ? cur.x0 - w / 2 : Math.min(cur.x0, cur.x1)); n.y = Math.round(small ? cur.y0 - h / 2 : Math.min(cur.y0, cur.y1));
        edit((d) => { d.nodes.push(n); }); select([n.id]); setEditing(n.id); onToolDone?.();
      });
      return true;
    }
    return false;
  };

  /* fundo: laço ou mover a visão */
  const onBackground = (e: RPE) => {
    if ((e.target as Element).closest('.pn-node, .pc-link-label')) return;
    const pan = e.button === 1 || e.button === 2 || space.current;
    if (pan) {
      e.preventDefault();
      const x0 = e.clientX; const y0 = e.clientY; const v0 = viewRef.current;
      host.current!.classList.add('panning');
      follow((ev) => setView({ ...v0, x: v0.x + ev.clientX - x0, y: v0.y + ev.clientY - y0 }), () => host.current?.classList.remove('panning'));
      return;
    }
    if (e.button !== 0) return;
    if (startTool(e)) return;
    const a = toWorld(e.clientX, e.clientY); const add = e.shiftKey; let moved = false;
    let cur = { x0: a.x, y0: a.y, x1: a.x, y1: a.y };
    follow((ev) => {
      const b = toWorld(ev.clientX, ev.clientY); cur = { ...cur, x1: b.x, y1: b.y };
      if (Math.abs(ev.clientX - e.clientX) + Math.abs(ev.clientY - e.clientY) > 4) moved = true;
      if (moved) setBox(cur);
    }, () => {
      setBox(null);
      if (!moved) { select([]); return; }
      const lx = Math.min(cur.x0, cur.x1); const ly = Math.min(cur.y0, cur.y1); const hx = Math.max(cur.x0, cur.x1); const hy = Math.max(cur.y0, cur.y1);
      const hit = nodes.filter((n) => inside(n, { x: lx, y: ly, w: hx - lx, h: hy - ly })).map((n) => n.id);
      select(add ? [...new Set([...store.use.getState().sel, ...hit])] : hit);
    });
  };

  /* peças: selecionar e arrastar (molduras levam o que está dentro) */
  const onNode = (e: RPE, n: N) => {
    if (e.button !== 0 || space.current) return;
    if ((e.target as Element).closest('textarea.pn-inline')) return;
    if (startTool(e)) return;
    e.stopPropagation();
    if ((e.target as Element).closest('button, input, textarea, .pn-handle')) return;
    const cur = store.use.getState().sel;
    const shiftAtStart = e.shiftKey;
    // Shift + clique (sem arrastar) soma ou tira da seleção; Shift + arrastar move com as guias de alinhamento.
    const ids = cur.includes(n.id) ? cur : shiftAtStart ? [...cur, n.id] : [n.id];
    if (!cur.includes(n.id) && !shiftAtStart) select(ids);
    const moving = new Set(ids);
    for (const f of nodes) if (f.type === 'moldura' && moving.has(f.id)) for (const m of nodes) if (m.id !== f.id && inside(m, f)) moving.add(m.id);
    const list = [...moving];
    const movingNodes = nodes.filter((m) => moving.has(m.id));
    const bounds = movingNodes.reduce((b, m) => ({ x: Math.min(b.x, m.x), y: Math.min(b.y, m.y), x2: Math.max(b.x2, m.x + m.w), y2: Math.max(b.y2, m.y + m.h) }), { x: Infinity, y: Infinity, x2: -Infinity, y2: -Infinity });
    const rest = nodes.filter((m) => !moving.has(m.id) && m.type !== 'moldura');
    const x0 = e.clientX; const y0 = e.clientY; let moved = false; let last = { dx: 0, dy: 0 };
    const offset = (ev: PointerEvent) => {
      const z = viewRef.current.zoom; let dx = (ev.clientX - x0) / z; let dy = (ev.clientY - y0) / z;
      if (ev.shiftKey) {
        const box0 = { x: bounds.x + dx, y: bounds.y + dy, w: bounds.x2 - bounds.x, h: bounds.y2 - bounds.y };
        const snap = snapGuides(box0, rest.map((m) => ({ x: m.x, y: m.y, w: m.w, h: m.h })), 8 / z);
        dx += snap.dx; dy += snap.dy; setGuides(snap.guides);
      } else setGuides([]);
      return { dx: Math.round(dx), dy: Math.round(dy) };
    };
    follow((ev) => {
      if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 3) { if (!moved && shiftAtStart && !cur.includes(n.id)) select(ids); moved = true; }
      if (!moved) return;
      last = offset(ev); setDrag({ ids: list, ...last });
    }, () => {
      setDrag(null); setGuides([]);
      if (!moved) { if (shiftAtStart) select(cur.includes(n.id) ? cur.filter((x) => x !== n.id) : [...cur, n.id]); return; }
      const { dx, dy } = last;
      if (Math.abs(dx) + Math.abs(dy) < 1) return;
      edit((d) => { for (const m of d.nodes) if (moving.has(m.id)) { m.x += dx; m.y += dy; } });
    });
  };

  const onResize = (e: RPE, n: N) => {
    e.stopPropagation(); e.preventDefault();
    const x0 = e.clientX; const y0 = e.clientY; let w = n.w; let h = n.h;
    const keep = ratio(n);
    follow((ev) => {
      const z = viewRef.current.zoom;
      w = Math.max(keep ? 110 : 120, Math.round(n.w + (ev.clientX - x0) / z));
      h = keep ? Math.round(w * keep) : Math.max(70, Math.round(n.h + (ev.clientY - y0) / z));
      setResize({ id: n.id, w, h });
    }, () => {
      setResize(null);
      if (w !== n.w || h !== n.h) edit((d) => { const m = d.nodes.find((x) => x.id === n.id); if (m) { m.w = w; m.h = h; } });
    });
  };

  const onWire = (e: RPE, n: N, side: Side) => {
    e.stopPropagation(); e.preventDefault();
    follow((ev) => { const p = toWorld(ev.clientX, ev.clientY); setWire({ from: n.id, side, x: p.x, y: p.y }); }, (ev) => {
      setWire(null);
      const p = toWorld(ev.clientX, ev.clientY);
      const target = [...nodes].reverse().find((m) => m.id !== n.id && m.type !== 'moldura' && p.x >= m.x && p.x <= m.x + m.w && p.y >= m.y && p.y <= m.y + m.h)
        ?? [...nodes].reverse().find((m) => m.id !== n.id && p.x >= m.x && p.x <= m.x + m.w && p.y >= m.y && p.y <= m.y + m.h);
      if (!target) return;
      if (doc.links.some((l) => (l.from === n.id && l.to === target.id))) return;
      const id = uid('l');
      // Chega pelo lado da peça mais perto de onde a ligação foi solta (no meio da peça: o lado virado para a origem).
      const near = nearestSide(target, p);
      const inner = { x: target.x + target.w * 0.25, y: target.y + target.h * 0.25, w: target.w * 0.5, h: target.h * 0.5 };
      const toSide = inside({ ...p, w: 0, h: 0 }, inner) ? 'auto' : near;
      edit((d) => { d.links.push({ id, from: n.id, to: target.id, label: '', color: '#a3a3a3', fromSide: side, toSide, ...newLinkStyle() }); });
      select([], id);
    });
  };

  /* imagens soltas no quadro */
  const dropImages = async (files: File[], at: { x: number; y: number }) => {
    if (!spec.putImage) return;
    let i = 0;
    for (const f of files) {
      if (!f.type.startsWith('image/')) continue;
      try {
        const file = await spec.putImage(f, new Uint8Array(await f.arrayBuffer()));
        const size = await new Promise<{ w: number; h: number }>((res) => { const im = new Image(); im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => res({ w: 320, h: 230 }); im.src = URL.createObjectURL(f); });
        const w = 320; const h = Math.max(80, Math.round(w * (size.h / Math.max(1, size.w))));
        const node = spec.newNode('imagem', at.x + i * 30, at.y + i * 30, { image: file, w, h, title: '' });
        node.x = Math.round(at.x + i * 30 - w / 2); node.y = Math.round(at.y + i * 30 - h / 2);
        edit((d) => { d.nodes.push(node); }); select([node.id]); i++;
      } catch (err) { toast(errorText(err), 'error'); }
    }
  };
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input, textarea')) return;
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
      if (!files.length) return;
      e.preventDefault(); void dropImages(files, controller.centerWorld());
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  const onLink = (title: string) => {
    if (spec.onLink) { spec.onLink(title); return; }
    const t = findByTitle(nodes, title);
    if (t) { controller.focus(t.id); return; }
    const c = controller.centerWorld(); const node = spec.newNode('nota', c.x, c.y, { title });
    edit((d) => { d.nodes.push(node); }); select([node.id]);
    toast(`“${title}” ainda não existia: criei uma nota com esse nome.`, 'info');
  };

  const pos = (n: N): Box => {
    const off = drag && drag.ids.includes(n.id) ? drag : null;
    const rs = resize?.id === n.id ? resize : null;
    return { x: n.x + (off?.dx ?? 0), y: n.y + (off?.dy ?? 0), w: rs?.w ?? n.w, h: rs?.h ?? n.h };
  };
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const frames = nodes.filter((n) => n.type === 'moldura');
  const others = nodes.filter((n) => n.type !== 'moldura');
  const searching = search.trim().length > 0;
  const textEdges = useMemo(() => {
    if (!textLinks) return [];
    const out: { a: string; b: string }[] = [];
    for (const n of nodes) for (const t of linksIn(n.body)) { const m = findByTitle(nodes, t); if (m && m.id !== n.id) out.push({ a: n.id, b: m.id }); }
    return out;
  }, [nodes, textLinks]);

  const inline = (n: N) => isText(n.type) || !!spec.editInline?.(n);
  const renderNode = (n: N) => {
    const b = pos(n); const s = sel.includes(n.id);
    return (
      <div
        key={n.id} className={`pn-node t-${n.type}${s ? ' selected' : ''}${searching && !matches(n, search) ? ' dim' : ''}${drag?.ids.includes(n.id) ? ' dragging' : ''}`}
        data-id={n.id}
        style={{ left: b.x, top: b.y, width: b.w, height: ratio(n) != null || n.type === 'texto' ? undefined : b.h, '--nc': n.color } as CSSProperties}
        onPointerDown={(e) => onNode(e, n)} onDoubleClick={(e) => { e.stopPropagation(); select([n.id]); if (inline(n)) { setEditing(n.id); return; } spec.onOpen?.(n); }}
      >
        {editing === n.id && inline(n)
          ? <InlineText n={n} store={store} onDone={() => setEditing(null)} />
          : isText(n.type) ? <TextView n={n} /> : spec.renderNode({ ...n, w: b.w }, { selected: s, dim: searching, onLink })}
        {n.type !== 'moldura' && !drag && SIDES.map((sd) => <span key={sd} className={`pn-handle wire ${sd}`} title="Arraste até outra ficha para ligar" onPointerDown={(e) => onWire(e, n, sd)} />)}
        {s && sel.length === 1 && <span className="pn-handle size" title="Arraste para mudar o tamanho" onPointerDown={(e) => onResize(e, n)} />}
      </div>
    );
  };

  // Textos crescem com o conteúdo: a altura medida vai para o arquivo (as ligações usam a altura).
  useLayoutEffect(() => {
    const el = host.current; if (!el) return;
    const fix: { id: string; h: number }[] = [];
    for (const n of nodes) {
      if (n.type !== 'texto') continue;
      const node = el.querySelector<HTMLElement>(`.pn-node[data-id="${CSS.escape(n.id)}"]`);
      if (node && Math.abs(node.offsetHeight - n.h) > 1) fix.push({ id: n.id, h: node.offsetHeight });
    }
    if (fix.length) edit((d) => { for (const f of fix) { const m = d.nodes.find((x) => x.id === f.id); if (m) m.h = f.h; } }, { history: false });
  });

  const gridSize = 32 * view.zoom;
  return (
    <div
      ref={host} className={`plan-canvas tool-${tool}`} onPointerDown={onBackground} onContextMenu={(e) => e.preventDefault()}
      onDoubleClick={(e) => { if ((e.target as Element).closest('.pn-node')) return; const p = toWorld(e.clientX, e.clientY); const n = spec.newNode('nota', p.x, p.y); edit((d) => { d.nodes.push(n); }); select([n.id]); if (inline(n)) setEditing(n.id); }}
      onDragOver={(e) => { const t = e.dataTransfer.types; if (t.includes('Files') || (spec.drop && t.includes(spec.drop.type))) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } }}
      onDrop={(e) => {
        const at = toWorld(e.clientX, e.clientY);
        if (spec.drop && e.dataTransfer.types.includes(spec.drop.type)) { e.preventDefault(); spec.drop.put(e.dataTransfer.getData(spec.drop.type), at); return; }
        const files = [...e.dataTransfer.files]; if (!files.length) return; e.preventDefault(); void dropImages(files, at);
      }}
      style={{ backgroundSize: `${gridSize}px ${gridSize}px`, backgroundPosition: `${view.x}px ${view.y}px` }}
    >
      <div className="pc-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>
        {frames.map(renderNode)}
        <svg className="pc-links" width="1" height="1">
          {textEdges.map((t, i) => {
            const A = byId.get(t.a); const B = byId.get(t.b); if (!A || !B) return null;
            const a = pos(A); const b = pos(B); const p1 = edgePoint(a, center(b)); const p2 = edgePoint(b, center(a));
            return <line key={`t${i}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className="pc-textlink" />;
          })}
          {doc.links.map((l) => {
            const A = byId.get(l.from); const B = byId.get(l.to); if (!A || !B) return null;
            const st = styleOf(l); const g = linkGeom(pos(A), l.fromSide, pos(B), l.toSide, st.kind);
            const on = selLink === l.id; const color = on ? BRAND : l.color;
            const cap = (c: typeof st.endCap, p: typeof g.end) => { const cp = capPath(c, st.width); return cp ? <path d={cp.d} transform={`translate(${p.x} ${p.y}) rotate(${p.angle})`} fill={cp.fill ? color : 'none'} stroke={color} strokeWidth={st.width} strokeLinejoin="round" strokeLinecap="round" /> : null; };
            return (
              <g key={l.id} className={`pc-link${on ? ' selected' : ''}`} onPointerDown={(e) => { e.stopPropagation(); select([], l.id); }}>
                <path d={g.d} className="hit" />
                <path d={g.d} className="vis" style={{ stroke: color, strokeWidth: st.width }} strokeDasharray={dashArray(st.dash, st.width)} strokeLinecap={st.dash === 'pontilhado' ? 'round' : 'butt'} strokeLinejoin="round" />
                {cap(st.startCap, g.start)}{cap(st.endCap, g.end)}
              </g>
            );
          })}
          {wire && (() => {
            const A = byId.get(wire.from); if (!A) return null;
            const st = newLinkStyle(); const g = linkGeom(pos(A), wire.side, wire, undefined, st.kind);
            return <path d={g.d} className="pc-wire" />;
          })()}
        </svg>
        {doc.links.filter((l) => l.label).map((l) => {
          const A = byId.get(l.from); const B = byId.get(l.to); if (!A || !B) return null;
          const g = linkGeom(pos(A), l.fromSide, pos(B), l.toSide, styleOf(l).kind);
          return <span key={l.id} className={`pc-link-label${selLink === l.id ? ' selected' : ''}`} style={{ left: g.mid.x, top: g.mid.y }} onPointerDown={(e) => { e.stopPropagation(); select([], l.id); }}>{l.label}</span>;
        })}
        {others.map(renderNode)}
        {guides.map((g, i) => <div key={i} className={`pc-guide ${g.axis}`} style={g.axis === 'x' ? { left: g.at, top: g.from - 12, height: g.to - g.from + 24 } : { top: g.at, left: g.from - 12, width: g.to - g.from + 24 }} />)}
        {box && <div className={`pc-box${tool === 'caixa' ? ' draw' : ''}`} style={{ left: Math.min(box.x0, box.x1), top: Math.min(box.y0, box.y1), width: Math.abs(box.x1 - box.x0), height: Math.abs(box.y1 - box.y0) }} />}
      </div>
      {!nodes.length && spec.empty}
    </div>
  );
}
