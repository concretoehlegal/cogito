import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { createSettings, normalizeValues } = require('../electron/core/settings.cjs');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cogito-cfg-'));
const file = (dir: string) => path.join(dir, '.cogito', 'configuracoes.json');
const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));

test('primeira abertura: sem arquivo, migra o localStorage uma vez só', async () => {
  const dir = tmp();
  const s = createSettings({ dataDir: dir, now: () => 1234 });
  assert.deepEqual(s.loadSync(), { exists: false, values: {} });
  const r = await s.migrate({ prefs: { sound: false }, theme: 'light' });
  assert.equal(r.migrated, true);
  assert.deepEqual(read(file(dir)), { version: 1, values: { prefs: { sound: false }, theme: 'light' }, migrated: { from: 'localStorage', at: 1234, keys: 2 } });
  // outra abertura: o arquivo manda, nada é migrado de novo
  const s2 = createSettings({ dataDir: dir });
  assert.equal(s2.loadSync().exists, true);
  const again = await s2.migrate({ theme: 'dark' });
  assert.equal(again.migrated, false); assert.equal(again.values.theme, 'light');
  assert.equal(read(file(dir)).values.theme, 'light');
});

test('gravar: muda chaves, null apaga, a versão anterior vira .bak', async () => {
  const dir = tmp(); const s = createSettings({ dataDir: dir });
  await s.set({ theme: 'dark', zoom: 1.2 });
  await s.set({ theme: 'light', zoom: null });
  assert.deepEqual(read(file(dir)).values, { theme: 'light' });
  assert.deepEqual(read(`${file(dir)}.bak`).values, { theme: 'dark', zoom: 1.2 });
  assert.deepEqual(createSettings({ dataDir: dir }).loadSync().values, { theme: 'light' });
});

test('gravações seguidas terminam na ordem (a última vence)', async () => {
  const dir = tmp(); const s = createSettings({ dataDir: dir });
  await Promise.all([1, 2, 3, 4, 5].map((n) => s.set({ zoom: n })));
  await s.flush();
  assert.equal(read(file(dir)).values.zoom, 5);
});

test('arquivo ilegível: guarda uma cópia e lê o .bak; sem .bak, começa vazio e aceita migrar', async () => {
  const dir = tmp(); const s = createSettings({ dataDir: dir });
  await s.set({ theme: 'light' }); await s.set({ theme: 'dark' });
  fs.writeFileSync(file(dir), '{ quebrado');
  const r = createSettings({ dataDir: dir, now: () => 99 }).loadSync();
  assert.deepEqual(r.values, { theme: 'light' }, 'veio do .bak');
  assert.ok(fs.existsSync(path.join(dir, '.cogito', 'configuracoes.corrompido-99.json')));
  const dir2 = tmp(); fs.mkdirSync(path.join(dir2, '.cogito')); fs.writeFileSync(file(dir2), 'xx');
  const s2 = createSettings({ dataDir: dir2 });
  assert.equal(s2.loadSync().exists, false);
  assert.equal((await s2.migrate({ theme: 'light' })).migrated, true);
});

test('normalização tolerante: chaves estranhas saem, desconhecidas ficam; recusa nomes inválidos e excesso', async () => {
  assert.deepEqual(normalizeValues({ theme: 'x', futuro: { a: 1 }, '../x': 1, 'a b': 2, vazio: null }), { theme: 'x', futuro: { a: 1 } });
  assert.deepEqual(normalizeValues([1, 2]), {}); assert.deepEqual(normalizeValues('x'), {});
  const s = createSettings({ dataDir: tmp() });
  await assert.rejects(s.set({ '../fora': 1 }));
  await assert.rejects(s.set({ grande: 'x'.repeat(1024 * 1024 + 1) }));
  await assert.rejects(s.set([1] as unknown as object));
});

test('interface: lê só as preferências antigas do localStorage, tolerante', async () => {
  const { legacyValues } = await import('../src/core/settings.ts');
  const ls: Record<string, string> = {
    'cogito.prefs': '{"sound":false}', 'cogito.theme': '"light"', 'cogito.zoom': '1.25', 'cogito.rightTab': 'null',
    'cogito.planTextLinks': '0', 'cogito.planLinkStyle': '{ quebrado', 'cogito.dados': '[1,2]', 'cogito.homeTab': '"livros"',
  };
  assert.deepEqual(legacyValues((k) => ls[k] ?? null), { prefs: { sound: false }, theme: 'light', zoom: 1.25, rightTab: false, planTextLinks: false });
  assert.deepEqual(legacyValues(() => { throw new Error('sem acesso'); }), {});
});
