import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARD_H_GUESS, PILLARS, PLANET_H, isOpen, layoutConstellation, mascotBox, pillarsOf, planetCells, planetWidth, type Layout, type Pillar } from '../src/lib/constellation.ts';
import { visibleModules } from '../src/core/modules.ts';

const SEM_RPG = pillarsOf(visibleModules({}));

test('pilares: Escrita, Quadro e Memórias e a extensão RPG abrem; os outros mostram a versão prevista', () => {
  assert.deepEqual(PILLARS.map((p) => p.id), ['escrita', 'quadro', 'financas', 'imagens', 'rpg']);
  assert.deepEqual(PILLARS.filter(isOpen).map((p) => p.id), ['escrita', 'quadro', 'rpg']);
  assert.deepEqual(PILLARS.filter((p) => !isOpen(p)).map((p) => p.plannedFor), ['1.2', '1.3'], 'versões do ROADMAP');
  assert.deepEqual(PILLARS.filter((p) => p.kind === 'extensao').map((p) => p.id), ['rpg']);
  assert.equal(new Set(PILLARS.map((p) => p.key)).size, PILLARS.length, 'teclas diferentes');
  assert.equal(new Set(PILLARS.map((p) => p.spot)).size, PILLARS.length, 'um lugar para cada planeta');
});

test('planetas: dentro da grade, iguais para o mesmo ângulo e diferentes quando giram', () => {
  for (const p of PILLARS) {
    const W = planetWidth(p);
    for (let rot = 0; rot < 7; rot += 0.35) {
      const cells = planetCells(p, rot);
      assert.ok(cells.length > 40, `${p.id}: planeta visível`);
      for (const [x, y] of cells) assert.ok(x >= 0 && x < W && y >= 0 && y < PLANET_H, `${p.id}: ${x},${y} fora da grade`);
      assert.equal(new Set(cells.map(([x, y]) => `${x},${y}`)).size, cells.length, `${p.id}: sem célula repetida`);
    }
    assert.deepEqual(planetCells(p, 1), planetCells(p, 1));
    assert.notDeepEqual(planetCells(p, 1), planetCells(p, 1.5), `${p.id}: gira`);
  }
});

test('planetas: Finanças tem anel e o RPG tem lua, fora do disco do planeta', () => {
  const outside = (id: string, rot: number) => {
    const p = PILLARS.find((q) => q.id === id)!; const cx = planetWidth(p) / 2; const cy = PLANET_H / 2;
    return planetCells(p, rot).filter(([x, y]) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > 9.2).length;
  };
  assert.ok(outside('financas', 0) > 10, 'anel');
  assert.ok([0, 1, 2, 3].some((r) => outside('rpg', r) > 3), 'lua');
  assert.equal(outside('escrita', 0), 0, 'Escrita sem anel nem lua');
});

type Box = { x0: number; y0: number; x1: number; y1: number; name: string };
function boxes(lay: Layout, cardH: number, pillars: Pillar[] = PILLARS): Box[] {
  const P = PLANET_H * lay.S; const m = mascotBox(lay.S);
  const out: Box[] = [{ name: 'Cogito', x0: lay.mascot.x - m.w / 2, y0: lay.mascot.y, x1: lay.mascot.x + m.w / 2, y1: lay.mascot.y + m.h }];
  pillars.forEach((p, i) => {
    const n = lay.nodes[i]; const pw = planetWidth(p) * lay.S;
    if (lay.list) out.push({ name: p.id, x0: n.x, y0: n.y, x1: n.x + pw + 16 + lay.cw, y1: n.y + Math.max(P, cardH) });
    else { const w = Math.max(pw, lay.cw + 8); out.push({ name: p.id, x0: n.x - w / 2, y0: n.y, x1: n.x + w / 2, y1: n.y + P + 10 + cardH + 8 }); }
  });
  return out;
}
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

test('constelação: em janelas comuns, nada fica por cima de nada nem sai do quadro', () => {
  for (const [W, H] of [[1000, 560], [1180, 640], [1280, 700], [1366, 620], [1600, 860], [1920, 1000]]) {
    const lay = layoutConstellation({ W, H, cardH: PILLARS.map(() => CARD_H_GUESS), measuredList: false });
    assert.equal(lay.list, false, `${W}×${H}: constelação`);
    const b = boxes(lay, CARD_H_GUESS);
    for (const x of b) assert.ok(x.x0 >= 0 && x.x1 <= W && x.y0 >= 0 && x.y1 <= H, `${W}×${H}: ${x.name} sai do quadro`);
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) assert.ok(!overlap(b[i], b[j]), `${W}×${H}: ${b[i].name} cobre ${b[j].name}`);
    assert.equal(lay.paths.length, PILLARS.length);
  }
});

test('lista: quadro estreito ou baixo empilha os planetas, sem sobrepor e sem passar da largura', () => {
  for (const [W, H] of [[420, 700], [600, 900], [900, 400]]) {
    const lay = layoutConstellation({ W, H, cardH: PILLARS.map(() => 100), measuredList: true });
    assert.equal(lay.list, true, `${W}×${H}: lista`);
    const b = boxes(lay, 100);
    for (const x of b) assert.ok(x.x0 >= 0 && x.x1 <= W, `${W}×${H}: ${x.name} passa da largura`);
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) assert.ok(!overlap(b[i], b[j]), `${W}×${H}: ${b[i].name} cobre ${b[j].name}`);
    assert.ok(lay.height >= b[b.length - 1].y1, 'altura cobre o último planeta (o quadro rola)');
  }
});

test('formato: a decisão é a mesma medindo na lista ou na constelação (não fica trocando)', () => {
  for (let W = 560; W <= 1400; W += 40) for (let H = 380; H <= 900; H += 20) {
    const fromWide = layoutConstellation({ W, H, cardH: PILLARS.map(() => 110), measuredList: false, wideCardH: 110 });
    const fromList = layoutConstellation({ W, H, cardH: PILLARS.map(() => 80), measuredList: true, wideCardH: 110 });
    assert.equal(fromWide.list, fromList.list, `${W}×${H}`);
  }
});

test('sem o RPG: quatro planetas, Escrita à esquerda, nada se sobrepõe', () => {
  assert.deepEqual(SEM_RPG.map((p) => `${p.id}:${p.spot}`), ['escrita:left', 'quadro:right', 'financas:br', 'imagens:bl']);
  for (const [W, H] of [[1000, 560], [1280, 700], [1600, 860]]) {
    const lay = layoutConstellation({ W, H, pillars: SEM_RPG, cardH: SEM_RPG.map(() => CARD_H_GUESS), measuredList: false });
    assert.equal(lay.list, false, `${W}×${H}`); assert.equal(lay.nodes.length, 4); assert.equal(lay.paths.length, 4);
    const b = boxes(lay, CARD_H_GUESS, SEM_RPG);
    for (const x of b) assert.ok(x.x0 >= 0 && x.x1 <= W && x.y0 >= 0 && x.y1 <= H, `${W}×${H}: ${x.name} sai do quadro`);
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) assert.ok(!overlap(b[i], b[j]), `${W}×${H}: ${b[i].name} cobre ${b[j].name}`);
  }
});
