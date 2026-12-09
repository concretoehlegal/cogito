import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { createBoards, normalizeBoard } = require('../electron/core/boards.cjs');
const { createWorkspace } = require('../electron/core/workspace.cjs');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cogito-quadros-'));
const fileOf = (dir: string, id: string) => path.join(dir, 'Quadros', id, 'quadro.json');
const readBoard = (dir: string, id: string) => JSON.parse(fs.readFileSync(fileOf(dir, id), 'utf8'));
const card = (id: string, extra = {}) => ({ id, type: 'nota', x: 0, y: 0, w: 200, h: 140, title: '', body: '', ...extra });

test('quadros: criar, listar, gravar com .bak, renomear; nome que não é texto vira "Novo quadro"', async () => {
  const dir = tmp();
  const bs = createBoards({ dataDir: dir });
  assert.deepEqual(await bs.list(), [], 'sem pasta Quadros: lista vazia, nada criado');
  assert.equal(fs.existsSync(path.join(dir, 'Quadros')), false);
  const a = await bs.create('Ideias');
  assert.match(a.id, /^quadro-[0-9a-f]{12}$/); assert.equal(a.name, 'Ideias');
  assert.equal((await bs.create({ sender: {} })).name, 'Novo quadro', 'o evento do IPC no lugar do nome');
  assert.equal((await bs.list()).length, 2);

  const b = await bs.read(a.id);
  b.nodes = [card('c1', { body: 'Comprar [[Pão]]' }), card('c2', { note: 'nota-0123456789ab' })];
  b.links = [{ id: 'l1', from: 'c1', to: 'c2' }];
  await bs.save(b);
  const disk = readBoard(dir, a.id);
  assert.equal(disk.version, 1); assert.equal(disk.nodes.length, 2); assert.equal(disk.nodes[1].note, 'nota-0123456789ab');
  assert.ok(fs.existsSync(`${fileOf(dir, a.id)}.bak`), 'versão anterior em .bak');
  assert.equal((await bs.list()).find((m: { id: string }) => m.id === a.id).notes, 1, 'conta os cartões ligados a notas');

  assert.equal((await bs.rename(a.id, '  Plano de viagem  ')).name, 'Plano de viagem');
  assert.equal(readBoard(dir, a.id).nodes.length, 2, 'renomear não perde as peças');
  await assert.rejects(bs.rename(a.id, '   '), /nome/);
  await assert.rejects(bs.read('../Livros'), /inválido/);
  await assert.rejects(bs.save({ id: '../x', nodes: [], links: [] }), /inválido/);
});

test('quadros: arquivo ilegível abre pelo .bak; campos estranhos são tolerados sem perder o resto', async () => {
  const dir = tmp();
  const bs = createBoards({ dataDir: dir });
  const { id } = await bs.create('Um');
  const b = await bs.read(id); b.nodes = [card('c1')]; await bs.save(b);
  b.nodes = [card('c1'), card('c2')]; await bs.save(b);
  fs.writeFileSync(fileOf(dir, id), '{ quebrado');
  assert.equal((await bs.read(id)).nodes.length, 1, 'lido do .bak');
  const n = normalizeBoard({ id: 'x', nodes: [null, card('a'), 3], links: [{ id: 'l' }, 'x'], view: { zoom: 'muito' }, extra: 42 }, 'quadro-0123456789ab');
  assert.deepEqual(n.nodes.map((x: { id: string }) => x.id), ['a']); assert.equal(n.links.length, 1);
  assert.deepEqual(n.view, { x: 0, y: 0, zoom: 1 }); assert.equal(n.name, 'Quadro'); assert.equal(n.extra, 42, 'campo desconhecido fica');
});

test('quadros: imagens vão para a pasta imagens; só nomes de imagem do quadro são servidos', async () => {
  const dir = tmp();
  const bs = createBoards({ dataDir: dir });
  const { id } = await bs.create('Fotos');
  const f = await bs.putFile(id, 'foto.JPEG', new Uint8Array([1, 2, 3]));
  assert.match(f, /^img-[0-9a-f]{12}\.jpg$/);
  assert.deepEqual([...fs.readFileSync(path.join(dir, 'Quadros', id, 'imagens', f))], [1, 2, 3]);
  await assert.rejects(bs.putFile(id, 'x.exe', new Uint8Array([1])), /imagens/);
  await assert.rejects(bs.putFile(id, 'x.png', new Uint8Array([])), /vazia/);
  await assert.rejects(bs.putFile('quadro-000000000000', 'x.png', new Uint8Array([1])), 'quadro que não existe');
  assert.equal(bs.localFile(id, f), path.join(dir, 'Quadros', id, 'imagens', f));
  for (const bad of ['../quadro.json', 'quadro.json', 'img-0123456789ab.exe']) assert.equal(bs.localFile(id, bad), null, bad);
  assert.equal(bs.localFile('../Livros', f), null);
});

test('quadros no registro: aparecem, vão para a lixeira e voltam, duplicam com imagens e sem backups', async () => {
  const dir = tmp();
  const bs = createBoards({ dataDir: dir });
  const ws = createWorkspace({ dataDir: dir, osTrash: async () => {} });
  const { id } = await bs.create('Mapa');
  const img = await bs.putFile(id, 'a.png', new Uint8Array([9]));
  const b = await bs.read(id); b.nodes = [card('c1', { type: 'imagem', image: img })]; await bs.save(b);
  const e = (await ws.list()).find((x: { id: string }) => x.id === id);
  assert.equal(e.kind, 'quadro'); assert.equal(e.module, 'quadro'); assert.equal(e.title, 'Mapa'); assert.equal(e.path, `Quadros/${id}/quadro.json`);

  const copy = await ws.duplicate('quadro', id);
  assert.match(copy.id, /^quadro-[0-9a-f]{12}$/); assert.equal(copy.title, 'Mapa (cópia)');
  const c = await bs.read(copy.id);
  assert.equal(c.nodes[0].image, img); assert.ok(fs.existsSync(path.join(dir, 'Quadros', copy.id, 'imagens', img)));
  assert.equal(fs.existsSync(path.join(dir, 'Quadros', copy.id, 'backups')), false);
  assert.equal(readBoard(dir, id).name, 'Mapa', 'original igual');

  const before = fs.readFileSync(fileOf(dir, id), 'utf8');
  await ws.trashObject('quadro', id);
  assert.equal(fs.existsSync(path.join(dir, 'Quadros', id)), false);
  const item = (await ws.trashList()).find((x: { id: string }) => x.id === id);
  assert.equal(item.kind, 'quadro'); assert.equal(item.title, 'Mapa');
  // ficha perdida: reconhecido como quadro pelo nome do arquivo (quadro.json), não como campanha
  fs.rmSync(path.join(dir, 'Lixeira', `${item.entry}.json`));
  assert.equal((await ws.trashList()).find((x: { id: string }) => x.id === id).kind, 'quadro');
  const r = await ws.trashRestore(item.entry);
  assert.equal(r.kind, 'quadro');
  assert.equal(fs.readFileSync(fileOf(dir, id), 'utf8'), before, 'volta idêntico');
});
