import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.join(import.meta.dirname, '../src/core/board');

test('motor de quadro: não importa módulos nem extensões (só o Core, a ponte e utilidades)', () => {
  const bad: string[] = [];
  for (const f of fs.readdirSync(DIR)) {
    const src = fs.readFileSync(path.join(DIR, f), 'utf8');
    for (const m of src.matchAll(/(?:import|from)\s*['"]([^'"]+)['"]/g)) {
      if (/(^|\/)(planner|game|components|editor|export|modules)\//.test(m[1]) || /rpgBridge|docTabs/.test(m[1])) bad.push(`${f}: ${m[1]}`);
    }
  }
  assert.deepEqual(bad, []);
});

import { createBoardStore } from '../src/core/board/store.ts';
import type { BoardDoc } from '../src/core/board/model.ts';

type Doc = BoardDoc & { name: string };
const node = (id: string, x = 0) => ({ id, type: 'nota', x, y: 0, w: 100, h: 60, title: id, body: '' });
const doc = (): Doc => ({ id: 'q1', name: 'Quadro', view: { x: 0, y: 0, zoom: 1 }, nodes: [node('a')], links: [] });
function setup(fail = false) {
  const saved: Doc[] = []; const errors: unknown[] = [];
  const b = createBoardStore<Doc>({
    save: async (d) => { await new Promise((r) => setTimeout(r, 5)); if (fail) throw new Error('disco cheio'); saved.push(d); return { savedAt: saved.length }; },
    snapshot: (d) => ({ nodes: d.nodes, links: d.links, name: d.name }),
    onSaveError: (e) => errors.push(e),
  });
  b.load(doc(), 0);
  return { b, saved, errors };
}

test('estado do quadro: editar, desfazer e refazer; a visão não entra no desfazer', async () => {
  const { b } = setup();
  b.edit((d) => { d.nodes.push(node('b', 200)); });
  b.edit((d) => { d.name = 'Novo nome'; });
  b.edit((d) => { d.view = { x: 5, y: 5, zoom: 2 }; }, { history: false });
  assert.equal(b.use.getState().past.length, 2);
  b.undo();
  assert.equal(b.use.getState().doc!.name, 'Quadro'); assert.equal(b.use.getState().doc!.view.zoom, 2, 'a visão fica');
  b.undo();
  assert.deepEqual(b.use.getState().doc!.nodes.map((n) => n.id), ['a']);
  b.redo(); b.redo();
  assert.equal(b.use.getState().doc!.nodes.length, 2); assert.equal(b.use.getState().doc!.name, 'Novo nome');
  await b.flush();
});

test('estado do quadro: digitação seguida vira um passo só; seleção some com a peça desfeita', async () => {
  const { b } = setup();
  b.edit((d) => { d.nodes.push(node('b')); }); b.select(['b']);
  for (const t of ['O', 'Ol', 'Olá']) b.edit((d) => { d.nodes[1].body = t; }, { key: 'b:body' });
  assert.equal(b.use.getState().past.length, 2);
  b.undo(); assert.equal(b.use.getState().doc!.nodes[1].body, '');
  b.undo(); assert.deepEqual(b.use.getState().sel, []);
  await b.flush();
});

test('estado do quadro: grava uma vez de cada vez e a última versão é a que fica', async () => {
  const { b, saved } = setup();
  b.edit((d) => { d.name = '1'; });
  await new Promise((r) => setTimeout(r, 720)); // a primeira gravação começa
  b.edit((d) => { d.name = '2'; });
  await b.flush();
  assert.equal(saved.at(-1)!.name, '2'); assert.equal(b.use.getState().save, 'saved');
  assert.equal(b.use.getState().savedAt, saved.length);
});

test('estado do quadro: falha ao gravar avisa e fica em erro; fechar limpa', async () => {
  const { b, errors } = setup(true);
  b.edit((d) => { d.name = 'x'; });
  await b.flush();
  assert.equal(b.use.getState().save, 'error'); assert.match(String(errors[0]), /disco cheio/);
  b.clear(); assert.equal(b.use.getState().doc, null);
});
