/*
 * Motor de quadro (1.1-b, ADR-016 item 3): o que todo quadro infinito do COGITO tem em comum — formato das peças e
 * das ligações, geometria e os links [[Título]] no texto. Nada de RPG aqui: o Planejador (extensão RPG) e os Quadros
 * do pilar Quadro e Memórias usam este motor. O Core não importa módulos.
 */

/** Aparência do texto (peças Texto e Caixa de texto). */
export interface NodeFont { size?: number; align?: 'left' | 'center' | 'right'; bold?: boolean; italic?: boolean }

/** O mínimo que o motor precisa de uma peça do quadro. Cada quadro acrescenta os seus campos. */
export interface BoardNode {
  id: string; type: string; x: number; y: number; w: number; h: number;
  title: string; body: string; font?: NodeFont;
  /** Cor de destaque (`--nc` no quadro) e imagem (nome do arquivo guardado pelo quadro). */
  color?: string; image?: string | null;
}

export type LinkSide = 'auto' | 'top' | 'right' | 'bottom' | 'left';
export type LinkKind = 'reta' | 'curva' | 'cotovelo';
export type LinkDash = 'solido' | 'tracejado' | 'pontilhado';
export type LinkCap = 'nenhuma' | 'seta' | 'triangulo' | 'circulo' | 'losango' | 'barra';
export interface BoardLink {
  id: string; from: string; to: string; label: string; color: string;
  /** Lado de saída e de chegada (auto: o lado virado para a outra peça). */
  fromSide?: LinkSide; toSide?: LinkSide;
  /** Formato da linha, traço, pontas e espessura. Ausentes: reta contínua com seta no fim (ligações antigas). */
  kind?: LinkKind; dash?: LinkDash; startCap?: LinkCap; endCap?: LinkCap; width?: number;
}
export interface BoardView { x: number; y: number; zoom: number }

/** Documento de quadro: peças, ligações e a visão (posição e zoom) gravada junto. */
export interface BoardDoc<N extends BoardNode = BoardNode> { id: string; view: BoardView; nodes: N[]; links: BoardLink[] }

export const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/* ───────────── texto e [[links]] ───────────── */

export const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const LINK = /\[\[([^\]\n]{1,80})\]\]/g;

/** Títulos citados no texto como [[Título]]. */
export function linksIn(body: string): string[] {
  const out: string[] = []; let m: RegExpExecArray | null;
  LINK.lastIndex = 0;
  while ((m = LINK.exec(body))) out.push(m[1].trim());
  return out;
}
/** Trechos do texto: texto comum e links (para desenhar os links como etiquetas clicáveis). */
export function segments(body: string): ({ text: string } | { link: string })[] {
  const out: ({ text: string } | { link: string })[] = []; let last = 0; let m: RegExpExecArray | null;
  LINK.lastIndex = 0;
  while ((m = LINK.exec(body))) {
    if (m.index > last) out.push({ text: body.slice(last, m.index) });
    out.push({ link: m[1].trim() });
    last = m.index + m[0].length;
  }
  if (last < body.length) out.push({ text: body.slice(last) });
  return out;
}
export const findByTitle = <N extends { title: string }>(nodes: N[], title: string): N | null => { const t = norm(title); return nodes.find((n) => n.title && norm(n.title) === t) ?? null; };
/** Peças que citam esta ([[Título]] no texto). */
export const backlinks = <N extends { id: string; title: string; body: string }>(nodes: N[], node: N) => (node.title ? nodes.filter((n) => n.id !== node.id && linksIn(n.body).some((l) => norm(l) === norm(node.title))) : []);

/** Busca sem acento em título, subtítulo, texto e etiquetas. */
export const matches = (n: { title: string; body: string; subtitle?: string; tags?: string[] }, q: string) => {
  const t = norm(q); return !t || [n.title, n.subtitle ?? '', n.body, ...(n.tags ?? [])].some((x) => norm(x).includes(t));
};

/* ───────────── geometria ───────────── */

export interface Box { x: number; y: number; w: number; h: number }
export interface Pt { x: number; y: number }
export const center = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
/** Ponto em que a reta do centro de A até B sai da borda de A. */
export function edgePoint(a: Box, toward: Pt) {
  const c = center(a); const dx = toward.x - c.x; const dy = toward.y - c.y;
  if (!dx && !dy) return c;
  const sx = dx ? (a.w / 2) / Math.abs(dx) : Infinity; const sy = dy ? (a.h / 2) / Math.abs(dy) : Infinity;
  const s = Math.min(sx, sy);
  return { x: c.x + dx * s, y: c.y + dy * s };
}
export const inside = (inner: Box, outer: Box) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h;

/** Visão que enquadra todas as peças na área visível. */
export function fitView(nodes: Box[], vw: number, vh: number): BoardView {
  if (!nodes.length) return { x: vw / 2, y: vh / 2, zoom: 1 };
  const minX = Math.min(...nodes.map((n) => n.x)); const minY = Math.min(...nodes.map((n) => n.y));
  const maxX = Math.max(...nodes.map((n) => n.x + n.w)); const maxY = Math.max(...nodes.map((n) => n.y + n.h));
  const zoom = Math.max(0.15, Math.min(1.4, Math.min((vw - 120) / (maxX - minX || 1), (vh - 120) / (maxY - minY || 1))));
  return { x: vw / 2 - ((minX + maxX) / 2) * zoom, y: vh / 2 - ((minY + maxY) / 2) * zoom, zoom };
}

/** Posição livre mais próxima de (x, y) para uma peça w × h, sem cobrir outras peças. */
export function freeSpot(nodes: Box[], x: number, y: number, w: number, h: number, gap = 24) {
  const hits = (bx: number, by: number) => nodes.some((n) => bx < n.x + n.w + gap && bx + w + gap > n.x && by < n.y + n.h + gap && by + h + gap > n.y);
  const x0 = Math.round(x - w / 2); const y0 = Math.round(y - h / 2);
  if (!hits(x0, y0)) return { x: x0, y: y0 };
  const step = 60;
  for (let ring = 1; ring < 40; ring++) {
    for (let i = -ring; i <= ring; i++) {
      for (const [dx, dy] of [[i, -ring], [i, ring], [-ring, i], [ring, i]]) {
        const bx = x0 + dx * step; const by = y0 + dy * step;
        if (!hits(bx, by)) return { x: bx, y: by };
      }
    }
  }
  return { x: x0, y: y0 };
}
