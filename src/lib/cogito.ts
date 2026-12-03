/*
 * Cogito, o mascote e logo do COGITO (ADR-017): um olho em pixel art chapada (sem contorno), com bracinhos e
 * perninhas, em verde-oliva. Aqui fica só a lógica pura — desenho em grade de pixels, olhar e pose a cada instante —,
 * sem DOM, para poder ser testada. O componente que desenha na tela é `src/components/Cogito.tsx`.
 */

/** Largura e altura da grade: 4 linhas de balão (zz, reticências, brilho) em cima de 13 do corpo. */
export const COGITO_W = 18;
export const EMOTE_ROWS = 4;
export const BODY_ROWS = 13;
export const COGITO_H = EMOTE_ROWS + BODY_ROWS;

/** Cores fixas do Cogito, iguais nos dois temas. Os balões usam a cor do texto do tema ('ink'). */
export const COGITO_COLORS = { body: '#7b8a3b', sclera: '#f4f1e8', pupil: '#121212' } as const;
export type Ink = keyof typeof COGITO_COLORS | 'ink';
export type Pixel = [x: number, y: number, ink: Ink];

export type Eye = 'open' | 'closed' | 'half' | 'happy';
export type Emote = '' | 'zz' | 'dots' | 'spark';
export type Arms = 'idle' | 'up' | 'pointL' | 'pointR';
export interface CogitoPose {
  /** Deslocamento da pupila em pixels da grade (−2…2 na horizontal, −1…1 na vertical). */
  gx: number; gy: number;
  eye: Eye; arms: Arms;
  /** Braço solto balançando, mão que aponta acenando, corpo subindo e descendo. */
  swing: boolean; wave: boolean; bob: boolean;
  /** Pé esquerdo e direito levantados. */
  legs: [boolean, boolean];
  emote: Emote; emoteFrame: number;
}

/** Corpo: B = pálpebra (oliva), W = branco do olho. Linhas 0–9 do corpo; as pernas ocupam as linhas 10–11. */
export const BODY = [
  '......BBBBBB......',
  '....BBBBBBBBBB....',
  '...BBBWWWWWWBBB...',
  '..BBBWWWWWWWWBBB..',
  '..BBWWWWWWWWWWBB..',
  '..BBWWWWWWWWWWBB..',
  '..BBBWWWWWWWWBBB..',
  '...BBBWWWWWWBBB...',
  '....BBBBBBBBBB....',
  '......BBBBBB......',
];
const HAPPY = [[6, 5], [7, 4], [8, 3], [9, 3], [10, 4], [11, 5]];
const Z = ['###', '..#', '.#.', '###'];
const SPARK = [[2, 0], [1, 1], [3, 1], [2, 2], [15, 1], [14, 2], [16, 2], [15, 3]];

/** Para onde a pupila vai, dada a distância (em pixels da tela) do alvo até o centro do olho. */
export function pupilOffset(dx: number, dy: number): { gx: number; gy: number } {
  const c = (v: number, d: number) => Math.max(-1, Math.min(1, v / d));
  const gx = Math.round(c(dx, 160) * 2) + 0;
  let gy = Math.round(c(dy, 140)) + 0;
  // No canto de cima à direita a pupila sairia do branco do olho.
  if (gx === 2 && gy === -1) gy = 0;
  return { gx, gy };
}

/** O que acontece neste instante; a pose sai daqui sem depender de relógio nem de tela. */
export interface Moment {
  frame: number; reduced: boolean; asleep: boolean; blinking: boolean; happy: boolean; hop: boolean; doubt: boolean;
  point: 'left' | 'right' | null; gx: number; gy: number;
}

export function poseFor(m: Moment): CogitoPose {
  const still = m.reduced || m.asleep; const odd = m.frame % 2 === 1;
  return {
    gx: m.asleep ? 0 : m.gx, gy: m.asleep ? 1 : m.gy,
    eye: m.happy ? 'happy' : m.asleep || m.blinking ? 'closed' : m.doubt ? 'half' : 'open',
    arms: m.hop ? 'up' : m.point && !m.asleep ? (m.point === 'left' ? 'pointL' : 'pointR') : 'idle',
    swing: !still && odd, wave: !m.reduced && odd, bob: !still && odd,
    legs: still ? [false, false] : [m.frame % 4 === 1, m.frame % 4 === 3],
    emote: m.asleep ? 'zz' : m.happy ? 'spark' : m.doubt ? 'dots' : '',
    emoteFrame: m.reduced ? 2 : m.frame,
  };
}

/** Pixels da pose, na ordem de desenho (o último escrito numa posição vence). */
export function cogitoPixels(p: CogitoPose): Pixel[] {
  const out: Pixel[] = [];
  const oy = EMOTE_ROWS; const by = oy + (p.bob ? 1 : 0);
  // perninhas: de pé, ou com o pé levantado
  const leg = (x: number, toe: number, lift: boolean) => {
    if (lift) out.push([x, oy + 10, 'body'], [x + toe, oy + 10, 'body']);
    else out.push([x, oy + 10, 'body'], [x, oy + 11, 'body'], [x + toe, oy + 11, 'body']);
  };
  leg(6, -1, p.legs[0]); leg(11, 1, p.legs[1]);
  // o olho
  const px0 = 8 + p.gx; const py0 = 3 + p.gy;
  for (let y = 0; y < BODY.length; y++) {
    for (let x = 0; x < COGITO_W; x++) {
      const ch = BODY[y][x];
      if (ch === '.') continue;
      let ink: Ink = ch === 'B' ? 'body' : 'sclera';
      if (ch === 'W') {
        if (p.eye === 'closed' || p.eye === 'happy') ink = 'body';
        else if (p.eye === 'half' && y <= 3) ink = y === 3 ? 'pupil' : 'body';
        else if (x >= px0 && x < px0 + 3 && y >= py0 && y < py0 + 3) ink = x === px0 + 2 && y === py0 ? 'sclera' : 'pupil';
      }
      out.push([x, y + by, ink]);
    }
  }
  if (p.eye === 'closed') for (let x = 5; x <= 12; x++) out.push([x, by + 5, 'pupil']);
  if (p.eye === 'happy') for (const [x, y] of HAPPY) out.push([x, y + by, 'pupil']);
  // bracinhos
  // levantado (pulo ou aceno), esticado (apontando) ou solto ao lado do corpo
  const arm = (x: number, hand: number, pointing: boolean) => (
    p.arms === 'up' || (pointing && p.wave) ? [[x, 4], [hand, 3]] : pointing ? [[x, 4], [hand, 4]] : [[x, 5], [hand, p.swing ? 6 : 5]]
  );
  const left = arm(1, 0, p.arms === 'pointL'); const right = arm(16, 17, p.arms === 'pointR');
  for (const [x, y] of [...left, ...right]) out.push([x, y + by, 'body']);
  // balões
  if (p.emote === 'zz') { const ox = p.emoteFrame % 2 ? 13 : 14; Z.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') out.push([ox + x, y, 'ink']); })); }
  if (p.emote === 'dots') for (let i = 0; i < Math.min(3, 1 + (p.emoteFrame % 4)); i++) out.push([12 + i * 2, 2, 'ink']);
  if (p.emote === 'spark') for (const [x, y] of SPARK) out.push([x, y, 'ink']);
  return out;
}
