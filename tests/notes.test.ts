import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { createNotes, parseNote, serializeNote, replaceLinks, checkTitle, derivedId } = require('../electron/core/notes.cjs');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cogito-notas-'));
const put = (dir: string, name: string, text: string) => { fs.mkdirSync(path.join(dir, 'Memorias'), { recursive: true }); fs.writeFileSync(path.join(dir, 'Memorias', name), text); };
const read = (dir: string, name: string) => fs.readFileSync(path.join(dir, 'Memorias', name), 'utf8');

test('cabeçalho: id, tags em lista ou em linhas, outras linhas mantidas; sem cabeçalho tudo é texto', () => {
  const a = parseNote('---\nid: nota-0123456789ab\ntags: [viagem, "ideias boas"]\naliases: [x]\n---\n# Oi\n');
  assert.equal(a.id, 'nota-0123456789ab'); assert.deepEqual(a.tags, ['viagem', 'ideias-boas']); assert.deepEqual(a.other, ['aliases: [x]']); assert.equal(a.body, '# Oi\n');
  const b = parseNote('---\ntags:\n  - um\n  - "#dois"\n---\ntexto');
  assert.deepEqual(b.tags, ['um', 'dois']); assert.equal(b.id, null); assert.equal(b.hasHeader, true);
  for (const raw of ['sem cabeçalho', '---\nsem fim', '--- \nnão é cabeçalho\n---\n']) { const c = parseNote(raw); assert.equal(c.hasHeader, false); assert.equal(c.body, raw); }
  const crlf = parseNote('﻿---\r\nid: nota-0123456789ab\r\n---\r\nlinha 1\r\nlinha 2');
  assert.equal(crlf.bom, true); assert.equal(crlf.eol, '\r\n'); assert.equal(crlf.body, 'linha 1\nlinha 2');
  assert.equal(serializeNote({ ...crlf, tags: ['a b'] }), '﻿---\r\nid: nota-0123456789ab\r\ntags: [a b]\r\n---\r\nlinha 1\r\nlinha 2'.replace('[a b]', '["a b"]'));
});

test('nomes: inválidos para o Windows ou para links são recusados', () => {
  assert.equal(checkTitle('  Viagem a Lisboa '), 'Viagem a Lisboa');
  for (const bad of ['', 'a/b', 'a:b', 'nota [x]', 'a#b', 'a|b', 'CON', 'fim.', '.oculta', 'x'.repeat(121)]) assert.throws(() => checkTitle(bad), bad);
});

test('links: troca alvo, mantém apelido e seção, ignora outros e é sem acento', () => {
  const r = replaceLinks('Ver [[Café]], [[cafe|o café]], [[Café#Preço]] e [[Cafeteria]].', 'Café', 'Café da manhã');
  assert.equal(r.n, 3);
  assert.equal(r.text, 'Ver [[Café da manhã]], [[Café da manhã|o café]], [[Café da manhã#Preço]] e [[Cafeteria]].');
});

test('notas: criar, listar, abrir e gravar; o cabeçalho de nota de fora só entra ao gravar', async () => {
  const dir = tmp(); put(dir, 'De fora.md', 'Escrita no Bloco de Notas\r\ncom [[Outra]]');
  const ns = createNotes({ dataDir: dir });
  const c = await ns.create(); assert.equal(c.title, 'Nova nota'); assert.match(c.id, /^nota-[0-9a-f]{12}$/);
  assert.equal((await ns.create()).title, 'Nova nota 2');
  assert.equal((await ns.create({ sender: {} } as unknown as string)).title, 'Nova nota 3', 'o evento do IPC no lugar do nome vira "Nova nota"');
  const all = await ns.list(); assert.equal(all.length, 4);
  const fora = all.find((n: { title: string }) => n.title === 'De fora');
  assert.equal(fora.id, derivedId('De fora.md')); assert.equal(fora.hasHeader, false); assert.equal(fora.body, 'Escrita no Bloco de Notas\ncom [[Outra]]');
  await ns.load(fora.id);
  assert.equal(read(dir, 'De fora.md'), 'Escrita no Bloco de Notas\r\ncom [[Outra]]', 'abrir não muda o arquivo');
  await ns.save(fora.id, { body: 'Escrita no Bloco de Notas\ncom [[Outra]]!', tags: ['casa'] });
  assert.equal(read(dir, 'De fora.md'), `---\r\nid: ${fora.id}\r\ntags: [casa]\r\n---\r\nEscrita no Bloco de Notas\r\ncom [[Outra]]!`);
  assert.equal((await ns.load(fora.id)).id, fora.id, 'o id não muda depois do cabeçalho');
  assert.ok(fs.existsSync(path.join(ns.paths.BAK, 'De fora.md')), 'versão anterior guardada fora da pasta das notas');
  assert.deepEqual(fs.readdirSync(path.join(dir, 'Memorias')).sort(), ['De fora.md', 'Nova nota 2.md', 'Nova nota 3.md', 'Nova nota.md']);
});

test('notas: mudou fora do app depois de aberta → o texto do app vai para uma nota de conflito', async () => {
  const dir = tmp(); const ns = createNotes({ dataDir: dir, now: () => new Date(2026, 11, 6, 10, 20, 30).getTime() });
  const { id } = await ns.create('Diário'); await ns.load(id);
  const outside = read(dir, 'Diário.md') + 'escrito em outro editor';
  fs.writeFileSync(path.join(dir, 'Memorias', 'Diário.md'), outside);
  const r = await ns.save(id, { body: 'escrito no COGITO' });
  assert.equal(r.conflict.title, 'Diário (conflito 20261206-102030)');
  assert.equal(read(dir, 'Diário.md'), outside, 'o arquivo de fora não é sobrescrito');
  assert.match(read(dir, 'Diário (conflito 20261206-102030).md'), /escrito no COGITO$/);
});

test('renomear: arquivo novo, links atualizados nas outras notas (com .bak), nomes repetidos recusados', async () => {
  const dir = tmp(); const ns = createNotes({ dataDir: dir });
  const a = await ns.create('Lisboa'); await ns.create('Porto');
  const b = await ns.create('Roteiro'); await ns.save(b.id, { body: 'Começa em [[Lisboa]] e vai ao [[lisboa#Bairros|bairro]]; depois [[Porto]].' });
  put(dir, 'Solta.md', 'Sem cabeçalho, cita [[Lisboa]].');
  const r = await ns.rename(a.id, 'Lisboa antiga');
  assert.equal(r.updated, 2);
  assert.match(read(dir, 'Roteiro.md'), /\[\[Lisboa antiga\]\] e vai ao \[\[Lisboa antiga#Bairros\|bairro\]\]; depois \[\[Porto\]\]\./);
  assert.equal(read(dir, 'Solta.md'), 'Sem cabeçalho, cita [[Lisboa antiga]].', 'nota de fora continua sem cabeçalho');
  assert.ok(fs.existsSync(path.join(ns.paths.BAK, 'Roteiro.md')));
  assert.equal((await ns.load(a.id)).title, 'Lisboa antiga', 'mesmo id depois de renomear');
  await assert.rejects(() => ns.rename(a.id, 'porto'), /Já existe/);
  await assert.rejects(() => ns.rename(a.id, 'a/b'), /não pode ter/);
  assert.equal((await ns.rename(a.id, 'LISBOA ANTIGA')).title, 'LISBOA ANTIGA', 'só maiúsculas também renomeia');
  // Nota de fora renomeada no app: ganha o cabeçalho com o id que já tinha.
  const solta = (await ns.list()).find((n: { title: string }) => n.title === 'Solta');
  await ns.rename(solta.id, 'Presa');
  assert.equal((await ns.load(solta.id)).title, 'Presa');
});
