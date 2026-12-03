/*
 * Cogito, o mascote e logo do COGITO (ADR-017), desenhado num canvas pixel a pixel (cerca de 9 quadros por segundo).
 * A pose de cada instante vem de src/lib/cogito.ts; aqui ficam só o relógio, o mouse e o desenho.
 */
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { BODY_ROWS, COGITO_COLORS, COGITO_H, COGITO_W, EMOTE_ROWS, cogitoPixels, poseFor, pupilOffset } from '../lib/cogito';

export interface CogitoHandle {
  /** Sorri e dá um pulinho (algo foi aberto). */
  cheer(): void;
  /** Faz cara de dúvida por um instante (algo que ainda não existe). */
  doubt(): void;
  /** Olha para um ponto da tela. */
  lookAt(x: number, y: number): void;
}

interface Props {
  /** Tamanho de cada pixel da grade, em pixels da tela. */
  scale?: number;
  /** Versão logo: só o corpo, parado, sem balões; só pisca. */
  logo?: boolean;
  /** Segue o mouse com o olhar (e olha em volta quando o mouse fica parado). */
  follow?: boolean;
  /** Aponta para um lado (o planeta sob o mouse). */
  point?: 'left' | 'right' | null;
  /** Cara de dúvida enquanto verdadeiro. */
  puzzled?: boolean;
  /** Dorme depois deste tempo sem mouse nem teclado (ms; 0 = nunca). */
  sleepAfter?: number;
  /** Para onde olhar quando o mouse fica parado (ex.: um planeta); sem isso, olha em volta ao acaso. */
  glance?: () => { x: number; y: number } | null;
  /** Avisado quando dorme e quando acorda. */
  onSleep?: (asleep: boolean) => void;
  className?: string;
  label?: string;
}

interface State {
  target: { x: number; y: number } | null; lastAct: number; nextWander: number; nextBlink: number;
  blinkUntil: number; happyUntil: number; hopUntil: number; doubtUntil: number; asleep: boolean;
}

function wake(s: State, onSleep?: (asleep: boolean) => void) {
  s.lastAct = performance.now();
  if (s.asleep) { s.asleep = false; onSleep?.(false); }
}

export const Cogito = forwardRef<CogitoHandle, Props>(function Cogito(props, ref) {
  const { scale = 4, logo = false, className, label = 'Cogito, o mascote do COGITO: um olho com bracinhos e perninhas' } = props;
  const wrap = useRef<HTMLSpanElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const live = useRef(props);
  live.current = props;
  const st = useRef<State>({ target: null, lastAct: 0, nextWander: 0, nextBlink: 2500, blinkUntil: 0, happyUntil: 0, hopUntil: 0, doubtUntil: 0, asleep: false });
  const rows = logo ? BODY_ROWS : COGITO_H;
  const top = logo ? EMOTE_ROWS : 0;

  useImperativeHandle(ref, () => ({
    cheer() {
      const s = st.current; const now = performance.now();
      s.happyUntil = now + 900; s.hopUntil = now + 450; wake(s, live.current.onSleep);
      const w = wrap.current;
      if (w) { w.classList.remove('hop'); void w.offsetWidth; w.classList.add('hop'); }
    },
    doubt() { st.current.doubtUntil = performance.now() + 1400; wake(st.current, live.current.onSleep); },
    lookAt(x, y) { st.current.target = { x, y }; wake(st.current, live.current.onSleep); },
  }), []);

  useEffect(() => {
    const canvas = cv.current; const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const s = st.current; s.lastAct = performance.now();
    const onMove = (e: PointerEvent) => { if (live.current.follow) s.target = { x: e.clientX, y: e.clientY }; wake(s, live.current.onSleep); };
    const onKey = () => wake(s, live.current.onSleep);
    document.addEventListener('pointermove', onMove); document.addEventListener('pointerdown', onMove); document.addEventListener('keydown', onKey);
    let frame = 0; let lastFrame = 0; let lastTick = 0; let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - lastTick < 110) return;
      lastTick = now;
      if (now - lastFrame > 500) { frame++; lastFrame = now; }
      const p = live.current; const still = reduced.matches || logo;
      const sleepAfter = p.sleepAfter ?? 0;
      if (!logo && sleepAfter > 0 && !s.asleep && !p.point && !p.puzzled && now - s.lastAct > sleepAfter) { s.asleep = true; p.onSleep?.(true); }
      const r = canvas.getBoundingClientRect(); const ex = r.left + r.width / 2; const ey = r.top + r.height * (EMOTE_ROWS - top + 4.5) / rows;
      if (p.follow && !s.asleep && !still && now - s.lastAct > 4000 && now > s.nextWander) {
        s.target = p.glance?.() ?? { x: ex + (Math.random() - 0.5) * 600, y: ey + (Math.random() - 0.5) * 360 };
        s.nextWander = now + 1800 + Math.random() * 1500;
      }
      if (now > s.nextBlink) { s.blinkUntil = now + 150; s.nextBlink = now + 2500 + Math.random() * 3000; }
      const g = s.target && !logo ? pupilOffset(s.target.x - ex, s.target.y - ey) : { gx: 0, gy: 0 };
      const pose = poseFor({
        frame: still ? 0 : frame, reduced: still, asleep: s.asleep, blinking: now < s.blinkUntil,
        happy: now < s.happyUntil, hop: !logo && now < s.hopUntil, doubt: !logo && (now < s.doubtUntil || !!p.puzzled),
        point: logo ? null : p.point ?? null, ...g,
      });
      if (logo) pose.emote = '';
      const ink = getComputedStyle(canvas).color;
      ctx.clearRect(0, 0, COGITO_W, rows);
      for (const [x, y, k] of cogitoPixels(pose)) { ctx.fillStyle = k === 'ink' ? ink : COGITO_COLORS[k]; ctx.fillRect(x, y - top, 1, 1); }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerdown', onMove); document.removeEventListener('keydown', onKey);
    };
  }, [logo, rows, top]);

  return (
    <span ref={wrap} className={`cogito${className ? ` ${className}` : ''}`} role={logo ? undefined : 'img'} aria-label={logo ? undefined : label} aria-hidden={logo || undefined}>
      <canvas ref={cv} width={COGITO_W} height={rows} style={{ width: COGITO_W * scale, height: rows * scale }} />
    </span>
  );
});
