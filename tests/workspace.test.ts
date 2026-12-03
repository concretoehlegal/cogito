import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { createWorkspace, normalizeState } = require('../electron/core/workspace.cjs');

/** Pasta de dados de mentira: dois livros (um só com .bak legível), uma campanha e coisas que não são objetos. */
function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cogito-ws-'));
  const put = (rel: string, data: unknown) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data)); };
  put('Livros/livro-aaaa1111/livro.json', { version: 1, id: 'livro-aaaa1111', title: 'Primeiro', chapters: [], createdAt: 10, updatedAt: 20 });
  put('Livros/livro-bbbb2222/livro.json', '{ quebrado');
  put('Livros/livro-bbbb2222/livro.json.bak', { version: 1, id: 'livro-bbbb2222', title: 'Recuperado', chapters: [], updatedAt: 5 });
  put('Livros/nome com espaço/livro.json', { title: 'Ignorado', chapters: [] });
  put('Planejador/plano-cccc3333/plano.json', { version: 1, id: 'plano-cccc3333', name: 'Mar', nodes: [], links: [], updatedAt: 30 });
  put('Planejador/plano-dddd4444/plano.json', { qualquer: 'coisa' });
  return dir;
}
const snapshot = (dir: string) => {
  const out: Record<string, string> = {};
  const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== '.cogito') walk(p); } else out[path.relative(dir, p)] = fs.readFileSync(p, 'utf8'); } };
  walk(dir); return out;
};

test('registro: acha livros e campanhas, lê o .bak de um ilegível e ignora o resto', async () => {
  const dir = fixture(); const ws = createWorkspace({ dataDir: dir });
  const items = await ws.list();
  assert.deepEqual(items.map((e: { id: string; kind: string; title: string }) => `${e.kind}:${e.id}:${e.title}`).sort(), [
    'campanha:plano-cccc3333:Mar', 'livro:livro-aaaa1111:Primeiro', 'livro:livro-bbbb2222:Recuperado',
  ]);
  const camp = items.find((e: { id: string }) => e.id === 'plano-cccc3333');
  assert.equal(camp.module, 'rpg'); assert.equal(camp.path, 'Planejador/plano-cccc3333/plano.json'); assert.equal(camp.favorite, false); assert.equal(camp.openedAt, 0);
  const index = JSON.parse(fs.readFileSync(ws.paths.INDEX, 'utf8'));
  assert.equal(index.version, 1); assert.equal(index.objects.length, 3);
});

test('favoritos e aberturas ficam no estado e sobrevivem a um registro novo', async () => {
  const dir = fixture(); const ws = createWorkspace({ dataDir: dir });
  await ws.setFavorite('livro-aaaa1111', true);
  await ws.touch('plano-cccc3333', 1000); await ws.touch('livro-aaaa1111', 2000);
  const again = await createWorkspace({ dataDir: dir }).list();
  const by = (id: string) => again.find((e: { id: string }) => e.id === id);
  assert.equal(by('livro-aaaa1111').favorite, true); assert.equal(by('livro-aaaa1111').openedAt, 2000);
  assert.equal(by('plano-cccc3333').openedAt, 1000); assert.equal(by('livro-bbbb2222').favorite, false);
  await ws.setFavorite('livro-aaaa1111', false);
  assert.equal((await createWorkspace({ dataDir: dir }).list()).some((e: { favorite: boolean }) => e.favorite), false);
  await assert.rejects(() => ws.setFavorite('../fora', true), /inválido/);
});

test('índice apagado é refeito; estado corrompido volta pelo .bak', async () => {
  const dir = fixture(); const ws = createWorkspace({ dataDir: dir });
  await ws.setFavorite('livro-aaaa1111', true); await ws.touch('livro-aaaa1111', 5); await ws.list();
  fs.rmSync(ws.paths.INDEX);
  assert.equal((await createWorkspace({ dataDir: dir }).list()).length, 3);
  assert.ok(fs.existsSync(ws.paths.INDEX), 'índice refeito');
  fs.writeFileSync(ws.paths.STATE, '{ estragado');
  const back = await createWorkspace({ dataDir: dir }).list();
  assert.equal(back.find((e: { id: string }) => e.id === 'livro-aaaa1111').favorite, true, 'favorito volta do .bak');
});

test('registro não toca nos arquivos do usuário', async () => {
  const dir = fixture(); const before = snapshot(dir); const ws = createWorkspace({ dataDir: dir });
  await ws.list(); await ws.setFavorite('plano-cccc3333', true); await ws.touch('livro-aaaa1111');
  assert.deepEqual(snapshot(dir), before);
  assert.deepEqual(fs.readdirSync(path.join(dir, '.cogito')).sort(), ['estado.json', 'estado.json.bak', 'indice.json']);
});

test('estado tolerante: campos estranhos viram vazios', () => {
  assert.deepEqual(normalizeState(null), { version: 1, favorites: {}, opened: {} });
  assert.deepEqual(normalizeState({ favorites: { 'livro-ok12': true, '../x': true, 'plano-no12': 'sim' }, opened: { 'livro-ok12': 7, 'livro-neg1': -1 } }),
    { version: 1, favorites: { 'livro-ok12': true }, opened: { 'livro-ok12': 7 } });
});
