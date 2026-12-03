import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODULES, isAvailable, isOffered, visibleModules } from '../src/core/modules.ts';

test('registro: quatro pilares e a extensão RPG, com manifestos completos', () => {
  assert.deepEqual(MODULES.map((m) => `${m.id}:${m.kind}`), ['escrita:pilar', 'quadro:pilar', 'financas:pilar', 'imagens:pilar', 'rpg:extensao']);
  assert.equal(new Set(MODULES.map((m) => m.id)).size, MODULES.length, 'ids únicos');
  assert.equal(new Set(MODULES.map((m) => m.key)).size, MODULES.length, 'teclas únicas');
  for (const m of MODULES) {
    assert.ok(m.name && m.short && m.key && m.num && m.sub, `${m.id}: textos`);
    assert.deepEqual(m.requires, [], `${m.id}: nada pago na 1.0 (ADR-012)`);
    if (!isAvailable(m)) assert.deepEqual(m.offers, [], `${m.id}: o que não existe não oferece nada`);
  }
  assert.deepEqual(MODULES.filter((m) => !isAvailable(m)).map((m) => m.plannedFor), ['1.1', '1.2', '1.3'], 'versões do ROADMAP');
});

test('extensões só aparecem ligadas; pilares sempre', () => {
  assert.deepEqual(visibleModules({}).map((m) => m.id), ['escrita', 'quadro', 'financas', 'imagens']);
  assert.deepEqual(visibleModules({ rpg: false }).map((m) => m.id), ['escrita', 'quadro', 'financas', 'imagens']);
  assert.deepEqual(visibleModules({ rpg: true }).map((m) => m.id), ['escrita', 'quadro', 'financas', 'imagens', 'rpg']);
  assert.deepEqual(visibleModules({ escrita: false }).map((m) => m.id)[0], 'escrita', 'pilar não desliga');
});

test('o que o RPG oferece ao Escritor só vale com ele ligado', () => {
  for (const o of ['escrita.blocos-rpg', 'escrita.tabela-rolagem', 'escrita.dados'] as const) {
    assert.equal(isOffered(o, { rpg: true }), true, o);
    assert.equal(isOffered(o, { rpg: false }), false, o);
  }
  assert.equal(isOffered('area', {}), true, 'a Escrita tem área própria');
});
