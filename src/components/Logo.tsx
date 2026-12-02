import { useEffect, useRef, type CSSProperties } from 'react';
import { GROUPS, level, programAt } from '../lib/xmasProgram';
import { xmasOn } from '../lib/season';
import { useApp } from '../store';
import { Cogito } from './Cogito';

/** Faixa superior da janela (área de arrastar), com o nome do aplicativo e, no Natal, as luzinhas. */
export function TitleStrip({ book }: { book?: string }) {
  const xmas = useApp((s) => xmasOn(s.prefs.xmas));
  return (
    <header className="titlestrip">
      <span className="strip-name">COGITO</span>
      {book && <span className="strip-book">{book}</span>}
      {xmas && <XmasLights />}
    </header>
  );
}

/** Gorro de Papai Noel em pixel art (10 × 7), em cima do Cogito do logo, na edição de Natal (ADR-010, ADR-017). */
const HAT = ['........WW', '.......RWW', '.....RRR..', '...RRRRD..', '.RRRRRRDD.', 'WWWWWWWWWW', 'WWWWWWWWWW'];
const HAT_INK: Record<string, string> = { R: '#d42f2f', D: '#a51f22', W: '#f4f1e8' };
function PixelHat({ s }: { s: number }) {
  return (
    <svg className="santa-hat" viewBox="0 0 10 7" width={10 * s} height={7 * s} shapeRendering="crispEdges" style={{ left: 4 * s, top: -5 * s }} aria-hidden>
      {HAT.flatMap((row, y) => [...row].map((ch, x) => (ch === '.' ? null : <rect key={`${x},${y}`} x={x} y={y} width="1" height="1" fill={HAT_INK[ch]} />)))}
    </svg>
  );
}

/** Logo do COGITO: o Cogito parado (só pisca; ADR-017); na edição de Natal, com gorro. */
export function BrandLogo({ size = 30 }: { size?: number }) {
  const xmas = useApp((s) => xmasOn(s.prefs.xmas));
  const s = Math.max(1, Math.round(size / 18));
  return (
    <span className={`brand-logo${xmas ? ' xmas' : ''}`} style={{ width: size, height: size } as CSSProperties}>
      <span className="brand-cogito"><Cogito logo scale={s} />{xmas && <PixelHat s={s} />}</span>
    </span>
  );
}

const BULBS = ['#ff4d4d', '#39d353', '#ffd23f', '#4dabff', '#ff7ad9', '#b8ff2c'];

/*
 * Relógio único do pisca-pisca clássico: todas as guirlandas na tela seguem o mesmo programa, no mesmo compasso.
 * A cada passo só muda a opacidade de 4 camadas por guirlanda (nada é redesenhado).
 */
type Layers = (SVGSVGElement | null)[];
const strings = new Set<Layers>();
let clock = 0;
function tick() {
  const { mode, t } = programAt(performance.now());
  const lv = Array.from({ length: GROUPS }, (_, g) => level(mode, g, t).toFixed(2));
  for (const layers of strings) layers.forEach((el, g) => { if (el && el.style.opacity !== lv[g]) el.style.opacity = lv[g]; });
}
function join(layers: Layers) {
  strings.add(layers); tick();
  if (!clock) clock = window.setInterval(tick, 80);
  return () => { strings.delete(layers); if (!strings.size) { window.clearInterval(clock); clock = 0; } };
}

/**
 * Fio de luzinhas de Natal (só enfeite: não recebe cliques). Leve de propósito: o fio e as lâmpadas são desenhados uma
 * vez; o brilho fica em 4 camadas, uma por grupo de lâmpadas, e só a opacidade de cada camada muda.
 * Animação "clássica": programa do pisca-pisca (sequência, alternado, ondas…); "suave": cintila devagar; "fixa": acesas.
 */
export function XmasLights({ segments = 36, className }: { segments?: number; className?: string }) {
  const anim = useApp((s) => s.prefs.xmasAnim);
  const layers = useRef<Layers>([]);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const mode = reduce ? 'fixa' : anim;
  useEffect(() => {
    if (mode !== 'classica') { layers.current.forEach((el) => { if (el) el.style.opacity = ''; }); return; }
    return join(layers.current);
  }, [mode]);
  // 8 bits: fio em escada de pixels, lâmpadas em blocos retos e brilho em degrau (sem desfoque).
  const seg = 96; const W = seg * segments;
  const Y = (x: number) => 2 + 2 * Math.round(7 * (1 - ((2 * x) / seg - 1) ** 2));
  let wire = `M0 ${Y(0)}`;
  for (let i = 0; i < segments; i++) for (let x = 4; x <= seg; x += 4) wire += `H${i * seg + x}V${Y(x % seg)}`;
  const bulbs = Array.from({ length: segments }, (_, i) => [18, 48, 78].map((x, j) => ({
    k: (i * 3 + j) % GROUPS, c: BULBS[(i * 3 + j) % BULBS.length], x: i * seg + x, y: Y(x) + 1,
  }))).flat();
  return (
    <span className={`xmas-lights anim-${mode}${className ? ` ${className}` : ''}`} aria-hidden>
      <svg width={W} height={28} viewBox={`0 0 ${W} 28`} shapeRendering="crispEdges">
        <path d={wire} fill="none" stroke="#3a4a36" strokeWidth="2" />
        {bulbs.map((b, i) => (
          <g key={i}>
            <rect x={b.x - 2} y={b.y} width="4" height="2" fill="#2b2b2b" />
            <g className="unlit" fill={b.c}><rect x={b.x - 3} y={b.y + 2} width="6" height="6" /><rect x={b.x - 2} y={b.y + 8} width="4" height="2" /></g>
          </g>
        ))}
      </svg>
      {Array.from({ length: GROUPS }, (_, k) => (
        <svg key={k} ref={(el) => { layers.current[k] = el; }} className={`xl-glow g${k}`} width={W} height={28} viewBox={`0 0 ${W} 28`} shapeRendering="crispEdges">
          {bulbs.filter((b) => b.k === k).map((b, i) => (
            <g key={i} style={{ color: b.c }}>
              <rect x={b.x - 5} y={b.y + 1} width="10" height="10" fill="currentColor" opacity=".25" />
              <g className="lit" fill="currentColor"><rect x={b.x - 3} y={b.y + 2} width="6" height="6" /><rect x={b.x - 2} y={b.y + 8} width="4" height="2" /></g>
              <rect x={b.x - 2} y={b.y + 3} width="2" height="2" fill="#fff" opacity=".7" />
            </g>
          ))}
        </svg>
      ))}
    </span>
  );
}
