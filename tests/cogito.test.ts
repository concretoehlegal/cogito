import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BODY, COGITO_COLORS, COGITO_H, COGITO_W, EMOTE_ROWS, cogitoPixels, poseFor, pupilOffset, type CogitoPose, type Ink, type Moment } from '../src/lib/cogito.ts';

/** Grade final de uma pose (o último pixel escrito numa posição vence). */
const grid = (p: CogitoPose) => { const g = new Map<string, Ink>(); for (const [x, y, k] of cogitoPixels(p)) g.set(`${x},${y}`, k); return g; };
const base: CogitoPose = { gx: 0, gy: 0, eye: 'open', arms: 'idle', swing: false, wave: false, bob: false, legs: [false, false], emote: '', emoteFrame: 0 };
const moment: Moment = { frame: 1, reduced: false, asleep: false, blinking: false, happy: false, hop: false, doubt: false, point: null, gx: 0, gy: 0 };
const count = (g: Map<string, Ink>, k: Ink) => [...g.values()].filter((v) => v === k).length;

test('olhar: centro olha em frente; longe, a pupila vai até a borda sem sair do olho', () => {
  assert.deepEqual(pupilOffset(0, 0), { gx: 0, gy: 0 });
  assert.deepEqual(pupilOffset(-20, 10), { gx: 0, gy: 0 });
  assert.deepEqual(pupilOffset(5000, 0), { gx: 2, gy: 0 });
  assert.deepEqual(pupilOffset(-5000, -5000), { gx: -2, gy: -1 });
  assert.deepEqual(pupilOffset(0, 5000), { gx: 0, gy: 1 });
  // canto de cima à direita: a pupila desce uma linha para caber no branco do olho
  assert.deepEqual(pupilOffset(5000, -5000), { gx: 2, gy: 0 });
  for (let dx = -400; dx <= 400; dx += 37) for (let dy = -400; dy <= 400; dy += 41) {
    const { gx, gy } = pupilOffset(dx, dy);
    assert.ok(gx >= -2 && gx <= 2 && gy >= -1 && gy <= 1, `${dx},${dy} → ${gx},${gy}`);
  }
});

test('pupila sempre inteira dentro do branco do olho, em todas as direções alcançáveis', () => {
  const offsets = new Set<string>();
  for (let dx = -400; dx <= 400; dx += 20) for (let dy = -400; dy <= 400; dy += 20) { const o = pupilOffset(dx, dy); offsets.add(`${o.gx},${o.gy}`); }
  for (const o of offsets) {
    const [gx, gy] = o.split(',').map(Number);
    const g = grid({ ...base, gx, gy });
    const pupil = [...g.entries()].filter(([, k]) => k === 'pupil').map(([pos]) => pos.split(',').map(Number));
    assert.equal(pupil.length, 8, `olhando ${o}: 3 × 3 menos o brilho`);
    for (const [x, y] of pupil) assert.equal(BODY[y - EMOTE_ROWS][x], 'W', `olhando ${o}: pupila em ${x},${y} fora do olho`);
  }
});

test('desenho cabe na grade e usa só as cores do Cogito e a do tema', () => {
  const eyes = ['open', 'closed', 'half', 'happy'] as const; const arms = ['idle', 'up', 'pointL', 'pointR'] as const;
  const emotes = ['', 'zz', 'dots', 'spark'] as const;
  for (const eye of eyes) for (const arm of arms) for (const emote of emotes) for (const bob of [false, true]) for (const wave of [false, true]) {
    for (const [x, y, k] of cogitoPixels({ ...base, eye, arms: arm, emote, bob, wave, swing: wave, legs: [bob, !bob], gx: 2, gy: 1, emoteFrame: 3 })) {
      assert.ok(x >= 0 && x < COGITO_W && y >= 0 && y < COGITO_H, `${eye}/${arm}/${emote}: pixel ${x},${y} fora da grade`);
      assert.ok(k === 'ink' || k in COGITO_COLORS);
      if (k === 'ink') assert.ok(y < EMOTE_ROWS, 'só os balões usam a cor do tema');
    }
  }
  assert.equal(COGITO_COLORS.body, '#7b8a3b', 'verde-oliva do ADR-017');
});

test('olho fechado e sorrindo: nada de branco; sorriso em "^"', () => {
  const closed = grid({ ...base, eye: 'closed' }); const happy = grid({ ...base, eye: 'happy' });
  assert.equal(count(closed, 'sclera'), 0); assert.equal(count(closed, 'pupil'), 8);
  assert.equal(count(happy, 'sclera'), 0); assert.equal(count(happy, 'pupil'), 6);
  const half = grid({ ...base, eye: 'half' });
  assert.ok(count(half, 'sclera') > 0 && count(half, 'sclera') < count(grid(base), 'sclera'), 'pálpebra caída cobre parte do olho');
});

test('pose: reduzir movimento deixa o corpo parado em qualquer quadro', () => {
  for (let frame = 0; frame < 8; frame++) {
    const p = poseFor({ ...moment, frame, reduced: true });
    assert.equal(p.bob, false); assert.equal(p.swing, false); assert.equal(p.wave, false);
    assert.deepEqual(p.legs, [false, false]);
  }
  const moving = [0, 1, 2, 3].map((frame) => poseFor({ ...moment, frame }));
  assert.ok(moving.some((p) => p.bob) && moving.some((p) => p.legs[0]) && moving.some((p) => p.legs[1]), 'sem a preferência, ele se mexe');
});

test('pose: dormir, sorrir, duvidar, pular e apontar', () => {
  const sleep = poseFor({ ...moment, asleep: true, gx: 2 });
  assert.equal(sleep.eye, 'closed'); assert.equal(sleep.emote, 'zz'); assert.equal(sleep.gx, 0); assert.equal(sleep.bob, false);
  assert.equal(poseFor({ ...moment, blinking: true }).eye, 'closed');
  const happy = poseFor({ ...moment, happy: true, blinking: true });
  assert.equal(happy.eye, 'happy', 'sorriso vence a piscada'); assert.equal(happy.emote, 'spark');
  const doubt = poseFor({ ...moment, doubt: true });
  assert.equal(doubt.eye, 'half'); assert.equal(doubt.emote, 'dots');
  assert.equal(poseFor({ ...moment, hop: true, point: 'left' }).arms, 'up');
  assert.equal(poseFor({ ...moment, point: 'left' }).arms, 'pointL');
  assert.equal(poseFor({ ...moment, point: 'right' }).arms, 'pointR');
  assert.equal(poseFor({ ...moment, point: 'right', asleep: true }).arms, 'idle', 'dormindo não aponta');
});
