// 1.0-e: Lixeira do COGITO e Duplicar. Excluir move para <dados>/Lixeira com ficha; [x] Lixeira lista e restaura;
// esvaziar (com confirmação) manda para a lixeira do sistema; duplicar livros e campanhas.
const { launch, shot, openArea, S } = require('./lib.cjs');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
(async () => {
  fs.rmSync(S + '/datalx', { recursive: true, force: true });
  const { app, win, logs, data } = await launch('datalx');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1440, 900));
  await win.waitForSelector('.hub-node');
  const docs = path.join(data, 'docs'); const trashDir = path.join(docs, 'Lixeira');
  const nav = (id) => `.shell-nav-item[data-nav="${id}"]`;
  const cards = () => win.locator('.book-card .book-info strong').allTextContents();
  const trashRows = () => win.locator('.arq-lixeira .arq-title').allTextContents();
  const menu = async (title, item) => { await win.locator(`.book-card:has-text("${title}") .icon-btn`).last().click({ force: true }); await win.click(`[role="menuitem"]:has-text("${item}")`); };

  // livro: duplicar
  await openArea(win, 'Escrita');
  await win.click('text=Novo livro >> nth=0'); await win.fill('.modal input', 'Para apagar'); await win.click('.modal >> text=Criar livro');
  await win.waitForSelector('.page-content'); await win.click(nav('escrita')); await win.waitForSelector('.book-grid');
  await menu('Para apagar', 'Duplicar'); await sleep(600);
  ok('duplicar livro cria a cópia', (await cards()).sort().join('|') === 'Para apagar|Para apagar (cópia)', (await cards()).join('|'));

  // excluir vai para a Lixeira do COGITO
  await menu('Para apagar (cópia)', 'Excluir'); await win.click('.modal button:has-text("Excluir livro")'); await sleep(600);
  ok('excluir tira o livro da lista', (await cards()).join('|') === 'Para apagar');
  const onDisk = fs.readdirSync(trashDir);
  ok('a pasta foi para <dados>/Lixeira, com a ficha ao lado', onDisk.filter((n) => n.endsWith('.json')).length === 1 && onDisk.some((n) => /^livro-.*-\d{8}-\d{6}$/.test(n)), onDisk.join(' '));
  await win.click('.hub-nav:has-text("Lixeira")'); await win.waitForSelector('.arq-lixeira'); await sleep(300);
  ok('[x] Lixeira lista o livro excluído', (await trashRows()).join('|') === 'Para apagar (cópia)');
  await shot(win, 'lx01-lixeira');

  // restaurar
  await win.click('.arq-lixeira .arq-restore'); await sleep(600);
  ok('restaurar esvazia a lixeira', (await trashRows()).length === 0 && (await win.locator('.arq-empty').count()) === 1);
  await openArea(win, 'Escrita');
  ok('restaurado volta à lista de livros', (await cards()).sort().join('|') === 'Para apagar|Para apagar (cópia)');

  // campanha: duplicar e excluir
  await openArea(win, 'RPG');
  await win.click('text=Nova campanha >> nth=0'); await win.fill('.plan-dialog-form input >> nth=0', 'Camp L'); await win.click('.modal >> text=Criar campanha');
  await win.waitForSelector('.plan-screen'); await win.click(nav('rpg')); await win.waitForSelector('.pd-row');
  await win.click('.pd-detail button[title="Duplicar"]'); await sleep(600);
  const camps = () => win.locator('.pd-row .pd-row-name strong').allTextContents();
  ok('duplicar campanha cria a cópia', (await camps()).sort().join('|') === 'Camp L|Camp L (cópia)', (await camps()).join('|'));
  await win.click('.pd-detail button[title="Excluir"]'); await win.click('.modal button:has-text("Excluir")'); await sleep(600);
  ok('excluir campanha tira da lista', (await camps()).length === 1);
  await openArea(win, 'Escrita'); await menu('Para apagar', 'Excluir'); await win.click('.modal button:has-text("Excluir livro")'); await sleep(500);
  await win.click('.hub-nav:has-text("Lixeira")'); await win.waitForSelector('.arq-lixeira'); await sleep(300);
  ok('lixeira com o livro e a campanha', (await trashRows()).length === 2);

  // esvaziar: confirmação e lixeira do sistema
  await win.click('.arq-lixeira button:has-text("Esvaziar lixeira")'); await win.waitForSelector('.modal');
  ok('esvaziar pede confirmação', (await win.locator('.modal').textContent()).includes('lixeira do sistema'));
  await win.click('.modal button:has-text("Esvaziar")'); await sleep(900);
  ok('esvaziada: lista vazia e nada sobra em <dados>/Lixeira', (await trashRows()).length === 0 && fs.readdirSync(trashDir).length === 0, fs.readdirSync(trashDir).join(' '));

  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));
  res.forEach((x) => console.log(x)); console.log('LOGS', JSON.stringify(logs));
  await app.close();
})().catch((e) => { res.forEach((x) => console.log(x)); console.error(e); process.exit(1); });
