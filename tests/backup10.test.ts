import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { createBackup10, walk } = require('../electron/core/backup10.cjs');

function dataDir(withFiles = true) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cogito-bk-'));
  const data = path.join(root, 'COGITO');
  fs.mkdirSync(data);
  if (withFiles) {
    const put = (rel: string, s: string) => { const f = path.join(data, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
    put('Livros/livro-aaaa1111/livro.json', '{"id":"livro-aaaa1111","title":"A","chapters":[]}');
    put('Livros/livro-aaaa1111/imagens/foto.png', 'x'.repeat(5000));
    put('Planejador/plano-bbbb2222/plano.json', '{"nodes":[],"links":[]}');
    put('Biblioteca/manual.pdf', 'p'.repeat(12000));
  }
  return { root, data };
}
const copies = (root: string) => fs.readdirSync(root).filter((n) => n.startsWith('COGITO-copia-antes-da-1.0-'));

test('cópia completa ao lado dos dados, conferida, e só uma vez', async () => {
  const { root, data } = dataDir();
  const before = await walk(data);
  const bk = createBackup10({ dataDir: data, now: () => new Date(2026, 11, 3, 10, 20, 30) });
  const r = await bk.run();
  assert.equal(r.state, 'feita'); assert.equal(r.fresh, true);
  assert.equal(path.basename(r.dest), 'COGITO-copia-antes-da-1.0-20261203-102030');
  assert.deepEqual(await walk(r.dest), before, 'mesmos arquivos e bytes');
  assert.equal(fs.readFileSync(path.join(r.dest, 'Biblioteca/manual.pdf'), 'utf8'), 'p'.repeat(12000));
  assert.deepEqual(await walk(data, true), before, 'dados intocados (a ficha fica em .cogito)');
  const again = await createBackup10({ dataDir: data }).run();
  assert.equal(again.state, 'feita'); assert.equal(again.fresh, false);
  assert.equal(copies(root).length, 1, 'não repete');
});

test('sem espaço: avisa, não copia e tenta de novo na próxima abertura', async () => {
  const { root, data } = dataDir();
  const r = await createBackup10({ dataDir: data, freeBytes: async () => 1000 }).run();
  assert.equal(r.state, 'sem-espaco'); assert.ok(r.need > r.free);
  assert.equal(copies(root).length, 0); assert.equal(fs.existsSync(path.join(data, '.cogito', 'copia-1.0.json')), false);
  const later = await createBackup10({ dataDir: data }).run();
  assert.equal(later.state, 'feita');
});

test('instalação nova (sem dados): nada a copiar, só anota', async () => {
  const { root, data } = dataDir(false);
  const r = await createBackup10({ dataDir: data }).run();
  assert.equal(r.state, 'nada'); assert.equal(copies(root).length, 0);
  assert.equal((await createBackup10({ dataDir: data }).run()).fresh, false);
});

test('chamadas ao mesmo tempo fazem uma cópia só', async () => {
  const { root, data } = dataDir();
  const bk = createBackup10({ dataDir: data });
  const [a, b] = await Promise.all([bk.run(), bk.run()]);
  assert.equal(a.dest, b.dest); assert.equal(copies(root).length, 1);
});

test('a .cogito fica de fora, mesmo mudando durante a cópia (índice e estado da 1.0)', async () => {
  const { root, data } = dataDir();
  fs.mkdirSync(path.join(data, '.cogito')); fs.writeFileSync(path.join(data, '.cogito', 'indice.json'), '{}');
  // simula o índice sendo regravado enquanto a cópia acontece
  const bk = createBackup10({ dataDir: data, freeBytes: async () => { fs.writeFileSync(path.join(data, '.cogito', 'estado.json'), '{"x":1}'); return Infinity; } });
  const r = await bk.run();
  assert.equal(r.state, 'feita', r.motivo); assert.equal(fs.existsSync(path.join(r.dest, '.cogito')), false);
  assert.equal(copies(root).length, 1);
});
