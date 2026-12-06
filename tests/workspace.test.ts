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

const put = (dir: string, rel: string, data: unknown) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data)); };

test('lixeira: excluir move com ficha, some da lista e restaura idêntico', async () => {
  const dir = fixture(); const ws = createWorkspace({ dataDir: dir });
  const file = path.join(dir, 'Livros/livro-aaaa1111/livro.json'); const before = fs.readFileSync(file, 'utf8');
  assert.equal(await ws.trashObject('livro', 'livro-aaaa1111'), 'Lixeira do COGITO');
  assert.equal(fs.existsSync(path.join(dir, 'Livros/livro-aaaa1111')), false);
  assert.equal((await ws.list()).some((e: { id: string }) => e.id === 'livro-aaaa1111'), false);
  const t = await ws.trashList();
  assert.equal(t.length, 1); assert.equal(t[0].title, 'Primeiro'); assert.equal(t[0].kind, 'livro'); assert.equal(t[0].legacy, false);
  const r = await ws.trashRestore(t[0].entry);
  assert.equal(r.id, 'livro-aaaa1111'); assert.equal(fs.readFileSync(file, 'utf8'), before);
  assert.deepEqual(await ws.trashList(), []); assert.deepEqual(fs.readdirSync(path.join(dir, 'Lixeira')), []);
  await assert.rejects(() => ws.trashRestore('../fora-20250101-101010'), /inválido/);
});

test('lixeira: reconhece itens antigos, não toca no resto, esvazia pela lixeira do sistema', async () => {
  const dir = fixture();
  put(dir, 'Lixeira/plano-eeee5555-20251201-101010/plano.json', { name: 'Antiga', nodes: [], links: [] });
  put(dir, 'Lixeira/anexo.pdf-20251201-101010', 'pdf');
  put(dir, 'Lixeira/qualquer/coisa.txt', 'x');
  // O item antigo tem a data da pasta: bem antes de agora, para a ordem não depender do relógio.
  const old = new Date(2025, 11, 1, 10, 10, 10); fs.utimesSync(path.join(dir, 'Lixeira/plano-eeee5555-20251201-101010'), old, old);
  const sent: string[] = [];
  const ws = createWorkspace({ dataDir: dir, osTrash: async (p: string) => { sent.push(path.basename(p)); fs.rmSync(p, { recursive: true }); } });
  await ws.trashObject('campanha', 'plano-cccc3333');
  const t = await ws.trashList();
  assert.deepEqual(t.map((x: { title: string; legacy: boolean }) => `${x.title}:${x.legacy}`), ['Mar:false', 'Antiga:true']);
  assert.equal(await ws.trashEmpty(), 2); assert.equal(sent.length, 2);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'Lixeira')).sort(), ['anexo.pdf-20251201-101010', 'qualquer']);
});

test('restaurar não sobrescreve um livro que já existe', async () => {
  const dir = fixture(); const ws = createWorkspace({ dataDir: dir });
  await ws.trashObject('livro', 'livro-aaaa1111');
  put(dir, 'Livros/livro-aaaa1111/livro.json', { id: 'livro-aaaa1111', title: 'Outro', chapters: [] });
  await assert.rejects(() => ws.trashList().then((t: { entry: string }[]) => ws.trashRestore(t[0].entry)), /Já existe um livro/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'Livros/livro-aaaa1111/livro.json'), 'utf8')).title, 'Outro');
});

test('duplicar: id novo, "(cópia)", imagens apontando para a cópia, sem backups; original igual', async () => {
  const dir = fixture();
  const src = 'Livros/livro-ffff6666';
  put(dir, `${src}/livro.json`, { version: 1, id: 'livro-ffff6666', title: 'Com foto', chapters: [{ id: 'c1', pages: [{ id: 'p1', content: { type: 'image', attrs: { src: 'cogito://app/__img/livro-ffff6666/foto.png' } } }] }] });
  put(dir, `${src}/livro.json.bak`, { id: 'livro-ffff6666', title: 'velho', chapters: [] });
  put(dir, `${src}/imagens/foto.png`, 'png'); put(dir, `${src}/anexos/ref.pdf`, 'pdf'); put(dir, `${src}/backups/livro-1.json`, '{}');
  const before = fs.readFileSync(path.join(dir, src, 'livro.json'), 'utf8');
  const ws = createWorkspace({ dataDir: dir });
  const r = await ws.duplicate('livro', 'livro-ffff6666');
  assert.match(r.id, /^livro-[0-9a-f]{12}$/); assert.equal(r.title, 'Com foto (cópia)');
  const copy = path.join(dir, 'Livros', r.id); const text = fs.readFileSync(path.join(copy, 'livro.json'), 'utf8');
  assert.ok(text.includes(`/__img/${r.id}/foto.png`) && !text.includes('livro-ffff6666'), 'imagens apontam para a cópia');
  assert.equal(JSON.parse(text).id, r.id);
  assert.deepEqual(fs.readdirSync(copy).sort(), ['anexos', 'imagens', 'livro.json'], 'sem backups nem .bak');
  assert.equal(fs.readFileSync(path.join(dir, src, 'livro.json'), 'utf8'), before, 'original igual');
  const c = await ws.duplicate('campanha', 'plano-cccc3333');
  assert.equal(c.title, 'Mar (cópia)'); assert.match(c.id, /^plano-/);
  const titles = (await ws.list()).map((e: { title: string }) => e.title);
  assert.ok(titles.includes('Com foto (cópia)') && titles.includes('Mar (cópia)') && titles.includes('Mar'));
});

const { createNotes } = require('../electron/core/notes.cjs');

test('notas no registro: aparecem com favorito e abertura; excluir, restaurar e duplicar', async () => {
  const dir = fixture(); const notes = createNotes({ dataDir: dir });
  const sent: string[] = [];
  const ws = createWorkspace({ dataDir: dir, notes, osTrash: async (p: string) => { sent.push(path.basename(p)); fs.rmSync(p, { recursive: true }); } });
  const n = await notes.create('Ideias'); await notes.save(n.id, { body: 'Uma [[ideia]]', tags: ['casa'] });
  put(dir, 'Memorias/Solta.md', 'sem cabeçalho');
  await ws.setFavorite(n.id, true); await ws.touch(n.id, 77);
  const items = await ws.list();
  const e = items.find((x: { id: string }) => x.id === n.id);
  assert.equal(e.kind, 'nota'); assert.equal(e.module, 'quadro'); assert.equal(e.title, 'Ideias'); assert.equal(e.path, 'Memorias/Ideias.md');
  assert.equal(e.favorite, true); assert.equal(e.openedAt, 77);
  assert.ok(items.some((x: { title: string; kind: string }) => x.title === 'Solta' && x.kind === 'nota'));
  const before = fs.readFileSync(path.join(dir, 'Memorias/Ideias.md'), 'utf8');

  const c = await ws.duplicate('nota', n.id);
  assert.equal(c.kind, 'nota'); assert.equal(c.title, 'Ideias (cópia)'); assert.notEqual(c.id, n.id);
  assert.equal(fs.readFileSync(path.join(dir, 'Memorias/Ideias (cópia).md'), 'utf8'), before.replace(n.id, c.id));

  assert.equal(await ws.trashObject('nota', n.id), 'Lixeira do COGITO');
  assert.equal(fs.existsSync(path.join(dir, 'Memorias/Ideias.md')), false);
  assert.equal((await ws.list()).some((x: { id: string }) => x.id === n.id), false);
  const t = await ws.trashList();
  assert.equal(t.length, 1); assert.equal(t[0].kind, 'nota'); assert.equal(t[0].title, 'Ideias');
  put(dir, 'Memorias/Ideias.md', 'outra com o mesmo nome');
  await assert.rejects(() => ws.trashRestore(t[0].entry), /Já existe uma nota/);
  fs.rmSync(path.join(dir, 'Memorias/Ideias.md'));
  assert.deepEqual(await ws.trashRestore(t[0].entry), { kind: 'nota', id: n.id, title: 'Ideias' });
  assert.equal(fs.readFileSync(path.join(dir, 'Memorias/Ideias.md'), 'utf8'), before, 'volta idêntica');
  assert.equal((await ws.list()).find((x: { id: string }) => x.id === n.id).favorite, true, 'favorito continua');
  assert.deepEqual(fs.readdirSync(path.join(dir, 'Lixeira')), []);
  await ws.trashObject('nota', c.id); assert.equal(await ws.trashEmpty(), 1); assert.equal(sent.length, 1);
});
