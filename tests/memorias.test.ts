import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allTags, backlinksOf, excerpt, findNote, linkQuery, searchNotes, suggest, targetsIn } from '../src/memorias/links.ts';
import { blocksOf, inlineOf } from '../src/core/markdown.ts';

const n = (id: string, title: string, body = '', tags: string[] = []) => ({ id, title, body, tags });
const notes = [
  n('a', 'Café', 'Prefiro [[Lisboa#Bairros|os bairros]] e [[porto]].', ['viagem']),
  n('b', 'Lisboa', 'Cidade. Ver [[Café]].', ['viagem', 'cidade']),
  n('c', 'Porto', 'Nada aqui.', ['Cidade']),
  n('d', 'Lista', '# Coisas\n- [ ] **comprar** pão\n> citação [[Café|o café]]'),
];

test('links: alvos sem repetir; apelido e seção não contam; citado por', () => {
  assert.deepEqual(targetsIn('[[Lisboa#Bairros|x]] [[lisboa]] [[Porto]] [[ ]]'), ['Lisboa', 'Porto']);
  assert.equal(findNote(notes, 'cafe')?.id, 'a');
  assert.deepEqual(backlinksOf(notes, notes[0]).map((x) => x.id), ['b', 'd']);
  assert.deepEqual(backlinksOf(notes, notes[2]).map((x) => x.id), ['a']);
});

test('sugestões: [[ aberto antes do cursor; quem começa com o digitado vem antes', () => {
  assert.deepEqual(linkQuery('Ver [[Li', 8), { start: 4, query: 'Li' });
  assert.equal(linkQuery('Ver [[Li]] e', 12), null);
  assert.equal(linkQuery('Ver [[Li\nx', 10), null);
  assert.deepEqual(suggest(notes, 'li', 'b').map((x) => x.title), ['Lista']);
  assert.deepEqual(suggest(notes, 'is').map((x) => x.title), ['Lisboa', 'Lista']);
  assert.deepEqual(suggest(notes, 'po').map((x) => x.title), ['Porto']);
});

test('lista: trecho sem símbolos, etiquetas contadas sem maiúsculas, busca e filtro', () => {
  assert.equal(excerpt(notes[3].body), 'Coisas comprar pão citação o café');
  assert.equal(excerpt('x'.repeat(200), 20).length, 20);
  assert.deepEqual(allTags(notes), [{ tag: 'viagem', count: 2 }, { tag: 'cidade', count: 2 }].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)));
  assert.deepEqual(searchNotes(notes, 'cafe').map((x) => x.id), ['a', 'b', 'd']);
  assert.deepEqual(searchNotes(notes, '', 'CIDADE').map((x) => x.id), ['b', 'c']);
  assert.deepEqual(searchNotes(notes, 'cidade', 'viagem').map((x) => x.id), ['b']);
});

test('Markdown: títulos, tarefas, código e links com apelido', () => {
  assert.deepEqual(blocksOf('# A\n- [ ] x\n- [x] y\n```\nlet a = 1;\n# não é título\n```\n#### D'), [
    { k: 'h1', text: 'A' }, { k: 'tasks', items: [{ done: false, text: 'x' }, { done: true, text: 'y' }] },
    { k: 'code', text: 'let a = 1;\n# não é título' }, { k: 'h3', text: 'D' },
  ]);
  assert.deepEqual(inlineOf('ver [[Lisboa#B|bairros]] e **isto**'), [
    { t: 'text', text: 'ver ' }, { t: 'link', target: 'Lisboa', text: 'bairros' }, { t: 'text', text: ' e ' }, { t: 'strong', text: 'isto' },
  ]);
});
