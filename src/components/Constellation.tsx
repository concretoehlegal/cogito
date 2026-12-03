/*
 * Tela Início (ADR-017): o Cogito no centro e cada pilar como um planeta em pixel art de 1 bit, ligados por linhas
 * tracejadas num quadro pontilhado. Quadro estreito ou baixo: lista vertical. O que ainda não existe aparece apagado,
 * com a versão prevista, e não abre nada. Posições e desenho dos planetas: src/lib/constellation.ts.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { PLANET_H, isOpen, layoutConstellation, mascotBox, planetCells, planetWidth, type Layout, type Pillar } from '../lib/constellation';
import { useApp } from '../store';
import { Cogito, type CogitoHandle } from './Cogito';
import { XmasLights } from './Logo';

interface Props {
  /** Planetas a mostrar (módulos visíveis do registro). */
  pillars: Pillar[];
  /** Abrir um pilar que já existe (Escrita, RPG). */
  onOpen: (p: Pillar) => void;
  /** Resposta para a barra de status (`> …`). */
  onSay: (text: string) => void;
  /** Enfeites de Natal ligados: as luzinhas ficam só aqui dentro do quadro (ADR-019). */
  xmas?: boolean;
}

const lower = (t: string) => t.toLowerCase();

export function Constellation({ pillars: PILLARS, onOpen, onSay, xmas }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLSpanElement | null)[]>([]);
  const nodes = useRef<(HTMLButtonElement | null)[]>([]);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const cogito = useRef<CogitoHandle>(null);
  const wideH = useRef(0);
  const theme = useApp((s) => s.theme);
  const [size, setSize] = useState({ W: 0, H: 0, n: 0 });
  const [lay, setLay] = useState<Layout | null>(null);
  const [hot, setHot] = useState<Pillar | null>(null);

  useEffect(() => { onSay('> pronto. passe o mouse sobre um planeta'); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Tamanho do quadro e dos cartões (a fonte pode terminar de carregar depois e mudar a altura deles).
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize((s) => ({ W: el.clientWidth, H: el.clientHeight, n: s.n + 1 })));
    ro.observe(el);
    for (const c of cards.current) if (c) ro.observe(c);
    return () => ro.disconnect();
  }, []);

  // Mede os cartões no formato atual e recalcula; para quando as posições deixam de mudar.
  useLayoutEffect(() => {
    if (!size.W) return;
    const cardH = cards.current.map((c) => c?.offsetHeight ?? 0);
    if (lay && !lay.list) wideH.current = Math.max(wideH.current, ...cardH);
    const next = layoutConstellation({ W: size.W, H: size.H, pillars: PILLARS, cardH, measuredList: !!lay?.list, wideCardH: wideH.current });
    setLay((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, [size, lay, PILLARS]);

  // Planetas girando em passos de pixel (~9 quadros por segundo); com "reduzir movimento", parados.
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const rot = PILLARS.map((_, i) => i * 1.7);
    let raf = 0; let last = 0;
    const draw = () => {
      const st = stage.current;
      if (!st) return;
      const cs = getComputedStyle(st);
      const ink = cs.getPropertyValue('--hub-ink').trim(); const ink2 = cs.getPropertyValue('--hub-ink2').trim(); const dim = cs.getPropertyValue('--hub-ink3').trim();
      PILLARS.forEach((p, i) => {
        const c = canvases.current[i]; const ctx = c?.getContext('2d');
        if (!c || !ctx) return;
        ctx.clearRect(0, 0, c.width, c.height);
        for (const [x, y, k] of planetCells(p, rot[i])) { ctx.fillStyle = k === 'dim' ? dim : isOpen(p) ? ink : ink2; ctx.fillRect(x, y, 1, 1); }
      });
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (reduced.matches || now - last < 110) return;
      last = now;
      PILLARS.forEach((p, i) => { rot[i] += isOpen(p) ? 0.05 : 0.03; });
      draw();
    };
    draw(); raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [theme, PILLARS]);

  // Pontos da grade que piscam de vez em quando (posições fixas, sorteadas uma vez por tamanho).
  const stars = useMemo(() => {
    if (!lay) return [];
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const cols = Math.max(1, Math.floor(size.W / 16)); const rows = Math.max(1, Math.floor(lay.height / 16));
    return Array.from({ length: Math.round((size.W * lay.height) / 20000) }, () => ({
      left: 16 * Math.floor(rnd() * cols) + 7.5, top: 16 * Math.floor(rnd() * rows) + 7.5,
      delay: -rnd() * 5, dur: 4 + rnd() * 4,
    }));
  }, [size.W, lay]);

  const centerOf = (i: number) => { const r = canvases.current[i]?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };
  const enter = (p: Pillar) => {
    setHot(p);
    onSay(isOpen(p) ? `> abrir ${lower(p.name)} · ${lower(p.sub)}` : `> ${lower(p.name)}: em breve, na versão ${p.plannedFor}`);
  };
  const leave = (p: Pillar) => setHot((h) => (h === p ? null : h));
  const press = (p: Pillar, i: number) => {
    if (isOpen(p)) {
      cogito.current?.cheer();
      const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280;
      window.setTimeout(() => onOpen(p), wait);
      return;
    }
    cogito.current?.doubt();
    const el = nodes.current[i];
    if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
    onSay(`> erro: ${lower(p.name)} chega na versão ${p.plannedFor}`);
  };

  // A lista de planetas pode mudar (extensão ligada ou desligada): até o cálculo novo, as posições antigas não servem.
  const fresh = !!lay && lay.nodes.length === PILLARS.length;
  const S = lay?.S ?? 3; const m = mascotBox(S);
  const point = hot && isOpen(hot) ? (hot.spot === 'left' || hot.spot === 'bl' ? 'left' : 'right') : null;

  return (
    <div className={`hub-stage${lay?.list ? ' list' : ''}`} ref={stage}>
      {xmas && <XmasLights className="board" />}
      {xmas && <span className="hub-edition">Edição “Pesadelos Antes do Natal”</span>}
      <div className={`hub-board${lay?.list ? ' list' : ''}`} style={{ height: lay?.height, visibility: lay ? undefined : 'hidden', '--cw': `${lay?.cw ?? 184}px` } as CSSProperties}>
        {stars.map((t, i) => <span key={i} className="hub-star" style={{ left: t.left, top: t.top, animationDelay: `${t.delay}s`, animationDuration: `${t.dur}s` }} />)}
        <svg className="hub-links" aria-hidden>
          {fresh && lay.paths.map((d, i) => <path key={PILLARS[i].id} d={d} className={hot?.id === PILLARS[i].id ? 'hot' : undefined} />)}
        </svg>
        <div className="hub-cogito" style={{ left: lay?.mascot.x, top: lay?.mascot.y }}>
          <Cogito
            ref={cogito} scale={m.M} follow sleepAfter={15000} point={point} puzzled={!!hot && !isOpen(hot)}
            glance={() => centerOf(Math.floor(Math.random() * PILLARS.length))}
            onSleep={(asleep) => onSay(asleep ? '> cogito dormiu. mexa o mouse para acordar' : '> cogito acordou')}
          />
          <span className="hub-cogito-name">COGITO</span>
        </div>
        {PILLARS.map((p, i) => (
          <button
            key={p.id} type="button" ref={(el) => { nodes.current[i] = el; }}
            className={`hub-node${isOpen(p) ? '' : ' off'}${hot === p ? ' hot' : ''}`} data-pillar={p.id}
            style={{ left: lay?.nodes[i]?.x, top: lay?.nodes[i]?.y, visibility: fresh ? undefined : 'hidden' }}
            aria-disabled={isOpen(p) ? undefined : true}
            aria-label={isOpen(p) ? `${p.name}: ${p.sub}. Abrir.` : `${p.name}: em breve, versão ${p.plannedFor}.`}
            onPointerEnter={() => enter(p)} onPointerLeave={() => leave(p)}
            onFocus={() => { enter(p); const c = centerOf(i); if (c) cogito.current?.lookAt(c.x, c.y); }} onBlur={() => leave(p)}
            onClick={() => press(p, i)}
          >
            <canvas ref={(el) => { canvases.current[i] = el; }} width={planetWidth(p)} height={PLANET_H} style={{ width: planetWidth(p) * S, height: PLANET_H * S }} />
            <span className="hub-card" ref={(el) => { cards.current[i] = el; }}>
              <i />
              <b>{p.num} {p.name}</b>
              <small>{p.sub}</small>
              <em>{isOpen(p) ? (p.kind === 'extensao' ? '[↵] Abrir / extensão' : '[↵] Abrir') : `Em breve / v${p.plannedFor}`}</em>
            </span>
          </button>
        ))}
        {lay && !lay.list && <div className="hub-hints">[Tab] navegar · [Enter] abrir · [T] tema</div>}
      </div>
    </div>
  );
}
