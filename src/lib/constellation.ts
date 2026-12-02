/*
 * Tela Início em constelação (ADR-017): os pilares e extensões viram planetas em volta do Cogito.
 * Lógica pura — lista dos pilares, desenho dos planetas em 1 bit e posições na tela —, sem DOM, para ser testada.
 * O componente que desenha é `src/components/Constellation.tsx`.
 */

/* ───────────── pilares ───────────── */

export type PlanetKind = 'ruled' | 'nodes' | 'bands' | 'blobs' | 'craters';
export interface PlanetSpec { kind: PlanetKind; ring?: boolean; moon?: boolean }
export type PillarId = 'escrita' | 'quadro' | 'financas' | 'imagens' | 'rpg';
export type Spot = 'top' | 'left' | 'right' | 'bl' | 'br';

export interface Pillar extends PlanetSpec {
  id: PillarId;
  /** Nome completo, nome curto (navegação) e tecla entre colchetes. */
  name: string; short: string; key: string;
  /** Número no cartão ("01.") ou "Ext." para extensões. */
  num: string; sub: string;
  /** Versão prevista quando ainda não existe (ROADMAP); ausente = já funciona. */
  version?: string;
  ext?: boolean;
  spot: Spot;
}

/** Os quatro pilares (ADR-014) e a extensão RPG (ADR-016), na ordem dos cartões. */
export const PILLARS: Pillar[] = [
  { id: 'escrita', name: 'Escrita', short: 'Escrita', key: '#', num: '01.', sub: 'Livros / Textos', kind: 'ruled', spot: 'top' },
  { id: 'quadro', name: 'Quadro e Memórias', short: 'Quadro', key: '*', num: '02.', sub: 'Quadro / Notas', version: '1.1', kind: 'nodes', spot: 'right' },
  { id: 'financas', name: 'Finanças', short: 'Finanças', key: '$', num: '03.', sub: 'Carteira / Orçamento', version: '1.2', kind: 'bands', ring: true, spot: 'br' },
  { id: 'imagens', name: 'Editor de imagens', short: 'Imagens', key: '%', num: '04.', sub: 'Edição / Criação', version: '1.3', kind: 'blobs', spot: 'bl' },
  { id: 'rpg', name: 'RPG', short: 'RPG', key: '&', num: 'Ext.', sub: 'Campanhas / Fichas', ext: true, kind: 'craters', moon: true, spot: 'left' },
];
export const isOpen = (p: Pillar) => !p.version;

/* ───────────── planetas em 1 bit ───────────── */

export const PLANET_H = 20;
export const planetWidth = (p: PlanetSpec) => (p.ring || p.moon ? 28 : 20);
export type Cell = [x: number, y: number, ink: 'ink' | 'dim'];

const TAU = Math.PI * 2;
const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const DOTS = [[0.3, -0.5], [1.4, 0.25], [2.5, -0.15], [3.6, 0.5], [4.6, -0.55], [5.5, 0.1]];
const CRATERS = [[0.6, 0.3, 0.32], [2.1, -0.45, 0.24], [3.4, 0.15, 0.36], [4.9, -0.2, 0.26]];
const wrap = (a: number) => ((a % TAU) + TAU) % TAU;
const angDist = (l1: number, a1: number, l2: number, a2: number) => {
  let d = Math.abs(wrap(l1) - l2); d = Math.min(d, TAU - d);
  return Math.hypot(d * Math.cos(a1), a1 - a2);
};

/**
 * Células acesas de um planeta girado `rot` radianos, com pontilhado ordenado (Bayer 4 × 4): 'ink' é a cor do planeta,
 * 'dim' o contorno do lado escuro e metade do anel. Cada tipo tem a sua textura: pautas (Escrita), pontos ligados
 * (Quadro), faixas e anel (Finanças), manchas (Imagens), crateras e lua (RPG).
 */
export function planetCells(p: PlanetSpec, rot: number): Cell[] {
  const W = planetWidth(p); const H = PLANET_H; const cx = W / 2; const cy = H / 2; const r = 8.6;
  const out: Cell[] = [];
  const ma = rot * 2.2; const mx = cx + Math.cos(ma) * 12.5; const my = cy + Math.sin(ma) * 4;
  const moon = (x: number, y: number) => !!p.moon && Math.hypot(x + 0.5 - mx, y + 0.5 - my) < 1.6;
  const ring = (x: number, y: number) => {
    if (!p.ring) return 0;
    const u = x + 0.5 - cx; const v = y + 0.5 - cy; const a = -0.3;
    const ru = u * Math.cos(a) + v * Math.sin(a); const rv = -u * Math.sin(a) + v * Math.cos(a);
    const e = (ru / 13.2) ** 2 + (rv / 3.4) ** 2;
    return e > 0.6 && e < 1 ? (rv < 0 ? 1 : 2) : 0;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const nx = (x + 0.5 - cx) / r; const ny = (y + 0.5 - cy) / r; const q = nx * nx + ny * ny; const rg = ring(x, y);
      if (q > 1) {
        if (rg) out.push([x, y, (x + y) % 2 ? 'ink' : 'dim']);
        else if (moon(x, y)) out.push([x, y, 'ink']);
        continue;
      }
      if (rg === 2) { out.push([x, y, (x + y) % 2 ? 'ink' : 'dim']); continue; }
      if (moon(x, y) && Math.sin(ma) > 0) { out.push([x, y, 'ink']); continue; }
      const nz = Math.sqrt(1 - q); const b = -0.5 * nx - 0.55 * ny + 0.67 * nz;
      const L = wrap(Math.atan2(nx, nz) + rot); const A = Math.asin(ny);
      let v = Math.max(0, Math.min(1, 0.12 + 0.9 * b));
      if (p.kind === 'ruled') { if (Math.abs(Math.sin(A * 6)) < 0.24) v *= 0.2; if (Math.abs(L - 1.2) < 0.14) v = Math.max(v, 0.95); }
      if (p.kind === 'nodes') v = DOTS.some(([l, a]) => angDist(L, A, l, a) < 0.26) ? 1 : v * 0.5;
      if (p.kind === 'bands' && Math.sin(A * 5 + Math.sin(L * 2) * 0.7) > 0.45) v *= 0.3;
      if (p.kind === 'blobs') {
        const n = Math.sin(L * 2 + 1) * Math.cos(A * 3) + Math.sin(L * 3 - A * 2 + 2) * 0.6;
        if (n > 0.6) v = Math.min(1, v + 0.45); else if (n < -0.5) v *= 0.15;
      }
      if (p.kind === 'craters') {
        for (const [l, a, s] of CRATERS) { const k = angDist(L, A, l, a); if (k < s) v *= 0.3; else if (k < s + 0.08 && b > 0.1) v = 1; }
      }
      if (v * 16 > B4[y & 3][x & 3]) out.push([x, y, 'ink']);
      else if (q > 0.78) out.push([x, y, 'dim']);
    }
  }
  return out;
}

/* ───────────── posições ───────────── */

/** Altura de cartão suposta quando não dá para medir no formato largo (título em duas linhas). */
export const CARD_H_GUESS = 118;
/** Medidas do Cogito na escala `S` dos planetas: pixel M = S + 3; canvas de 18 × 17 pixels e o nome embaixo. */
export function mascotBox(S: number) {
  const M = S + 3;
  return { M, w: 18 * M, h: 17 * M + 26, bodyCy: 8.5 * M, bodyTop: 4 * M };
}

export interface LayoutInput {
  /** Área visível do quadro, em pixels. */
  W: number; H: number;
  /** Altura medida de cada cartão (na ordem de PILLARS), no formato em que está agora. */
  cardH: number[];
  /** Formato em que os cartões foram medidos. */
  measuredList: boolean;
  /** Maior altura de cartão já vista no formato largo (para decidir sem ficar trocando de formato). */
  wideCardH?: number;
}
export interface Layout {
  /** Lista vertical (quadro estreito ou baixo) em vez de constelação. */
  list: boolean;
  /** Escala dos planetas (pixels da tela por pixel do planeta) e largura dos cartões. */
  S: number; cw: number;
  /** Altura total do quadro (na lista pode passar da área visível e rolar). */
  height: number;
  /** Cogito: centro horizontal e topo do canvas. */
  mascot: { x: number; y: number };
  /** Cada pilar: no formato largo, centro horizontal e topo; na lista, borda esquerda e topo. */
  nodes: { x: number; y: number }[];
  /** Ligações tracejadas (atributo `d` de um <path> SVG), uma por pilar. */
  paths: string[];
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function layoutConstellation(inp: LayoutInput): Layout {
  const { W, H } = inp;
  const wideH = Math.max(CARD_H_GUESS, inp.wideCardH ?? 0, ...(inp.measuredList ? [] : inp.cardH));
  // formato largo: Escrita no topo, RPG e Quadro dos lados, Imagens e Finanças embaixo
  // (planetas e Cogito diminuem até caber; se nem na menor escala couber, vira lista)
  for (let S = clamp(Math.round(Math.min(W / 260, H / 190)), 2, 4); W >= 640 && H >= 470 && S >= 2; S--) {
    const P = 20 * S; const m = mascotBox(S);
    const nodeH = P + 10 + wideH; const topB = 24 + nodeH; const botT = H - 40 - nodeH;
    const lo = topB + 16 + (m.bodyCy - m.bodyTop); const hi = botT - 24 - (m.h - m.bodyCy);
    const cy = (lo + hi) / 2;
    // os planetas laterais ficam na altura do Cogito, ou sobem o bastante para não encostar nos de baixo
    const sideTop = Math.min(cy - P / 2, botT - 16 - nodeH);
    if (lo <= hi && sideTop >= 24) {
      const cx = W / 2; const rx = Math.min(W * 0.34, 380); const sideCy = sideTop + P / 2;
      const nodes = PILLARS.map((p) => {
        if (p.spot === 'top') return { x: cx, y: 24 };
        if (p.spot === 'left' || p.spot === 'right') return { x: cx + (p.spot === 'left' ? -rx : rx), y: sideTop };
        return { x: cx + (p.spot === 'bl' ? -rx : rx) * 0.52, y: botT };
      });
      const bodyTop = cy - (m.bodyCy - m.bodyTop) - 8; const trunk = cy - m.bodyCy + m.h + 8; const midY = (trunk + botT) / 2;
      const side = (from: number, to: number) => (Math.abs(sideCy - cy) < 1 ? `M${from} ${cy}H${to}` : `M${from} ${cy}H${(from + to) / 2}V${sideCy}H${to}`);
      const paths = PILLARS.map((p, i) => {
        const n = nodes[i]; const half = (planetWidth(p) * S) / 2;
        if (p.spot === 'top') return `M${cx} ${bodyTop}V${topB + 10}`;
        if (p.spot === 'left') return side(cx - m.w / 2 - 10, n.x + half + 10);
        if (p.spot === 'right') return side(cx + m.w / 2 + 10, n.x - half - 10);
        return `M${cx} ${trunk}V${midY}H${n.x}V${botT - 10}`;
      });
      return { list: false, S, cw: W < 900 ? 168 : 184, height: H, mascot: { x: cx, y: cy - m.bodyCy }, nodes, paths };
    }
  }
  // lista: o Cogito no topo e os pilares um embaixo do outro, ligados por um tronco tracejado
  const S = 2; const P = 20 * S; const m = mascotBox(S);
  const x0 = 16 + 10 * S; const y0 = 16 + m.h + 28;
  const cw = clamp(W - 32 - P - 16 - 24, 150, 240);
  const nodes: { x: number; y: number }[] = []; const paths: string[] = [];
  let y = y0; let prev = 0;
  PILLARS.forEach((_, i) => {
    const h = Math.max(P, inp.measuredList ? inp.cardH[i] || CARD_H_GUESS : CARD_H_GUESS); const c = y + h / 2;
    nodes.push({ x: 16, y });
    paths.push(i === 0 ? `M${W / 2} ${16 + m.h + 4}V${y0 - 14}H${x0}V${c - P / 2 - 8}` : `M${x0} ${prev}V${c - P / 2 - 8}`);
    prev = c + P / 2 + 8; y += h + 26;
  });
  return { list: true, S, cw, height: y, mascot: { x: W / 2, y: 16 }, nodes, paths };
}
