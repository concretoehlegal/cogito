// 1.0-d (ADR-016): o RPG é uma extensão que liga e desliga nas Configurações. Pasta nova: desligado e nada dele à
// vista (nem no Escritor); ligar mostra tudo; desligar com campanha aberta fecha a aba sem apagar nada; quem já tem
// campanhas fica com ele ligado sozinho.
const { launch, shot, openArea, S } = require('./lib.cjs');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
(async () => {
  fs.rmSync(S + '/datarpg', { recursive: true, force: true });
  const { app, win, logs, data } = await launch('datarpg');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1440, 900));
  await win.waitForSelector('.hub-node');
  const pref = () => win.evaluate(() => JSON.parse(localStorage.getItem('cogito.prefs') || '{}').rpg);
  await win.waitForFunction(() => JSON.parse(localStorage.getItem('cogito.prefs') || '{}').rpg !== undefined);
  ok('pasta nova (sem campanhas): RPG desligado', (await pref()) === false);
  // pacotes JS na página (o Vite põe um <script> ou <link rel=modulepreload> para cada pacote que carrega)
  const rpgChunks = () => win.evaluate(() => [...document.querySelectorAll('script[src], link[rel=modulepreload]')].map((e) => (e.src || e.href).split('/').pop()).filter((n) => /^(PlanScreen|PlanList|state)-.*\.js$/.test(n)));
  ok('pacote do RPG não é carregado na Início', (await rpgChunks()).length === 0, (await rpgChunks()).join(' '));
  ok('Início sem o planeta e sem a navegação do RPG', (await win.locator('.hub-node[data-pillar="rpg"]').count()) === 0 && (await win.locator('.hub-nav:has-text("RPG")').count()) === 0 && (await win.locator('.hub-none').count()) === 1);
  await shot(win, 'rx01-sem-rpg');

  // Escritor sem as partes de RPG
  await openArea(win, 'Escrita');
  await win.click('text=Novo livro >> nth=0'); await win.fill('.modal input', 'Sem dados'); await win.click('.modal >> text=Criar livro');
  await win.waitForSelector('.page-content');
  const rpgParts = async () => [await win.locator('.rail-btn[title="Dados"]').count(), await win.locator('.insert-panel h4:has-text("Blocos de RPG")').count(), await win.locator('.insert-btn:has-text("Tabela de rolagem")').count()].join('');
  ok('Escritor sem aba Dados, blocos de RPG e tabela de rolagem', (await rpgParts()) === '000');
  ok('trilho sem [&]', (await win.locator('.shell-rail-item .k').allTextContents()).join('') === '[~][#][*][$][%][@][+][x][=][/]');

  // ligar pelas Configurações (pelo trilho)
  await win.click('.shell-rail-item:has-text("[=]")'); await win.waitForSelector('.rpg-switch');
  await win.locator('.rpg-switch input').check(); await win.click('.modal >> text=Concluir'); await sleep(300);
  ok('ligado: Escritor ganha Dados, blocos de RPG e tabela de rolagem', (await rpgParts()) === '111' && (await pref()) === true);
  ok('ligado: trilho ganha [&]', (await win.locator('.shell-rail-item .k').allTextContents()).includes('[&]'));

  // campanha aberta; desligar fecha a aba e não apaga nada
  await win.click('.shell-tab[data-kind="inicio"] .shell-tab-name'); await win.waitForSelector('.hub-nav');
  await openArea(win, 'RPG');
  await win.click('text=Nova campanha >> nth=0'); await win.fill('.plan-dialog-form input >> nth=0', 'Guardada'); await win.click('.modal >> text=Criar campanha');
  await win.waitForSelector('.plan-screen');
  ok('pacote do RPG carregado ao abrir a campanha', (await rpgChunks()).length >= 3, (await rpgChunks()).join(' '));
  const dir = path.join(data, 'docs', 'Planejador'); const planId = fs.readdirSync(dir)[0];
  await win.click('.shell-rail-item:has-text("[=]")'); await win.waitForSelector('.rpg-switch');
  await win.locator('.rpg-switch input').uncheck(); await win.click('.modal >> text=Concluir'); await sleep(800);
  ok('desligado com campanha aberta: a aba fecha e volta à Início', (await win.locator('.shell-tab[data-kind="campanha"]').count()) === 0 && (await win.locator('.plan-screen').count()) === 0);
  ok('desligar não apaga a campanha do disco', fs.existsSync(path.join(dir, planId, 'plano.json')));
  await win.click('.shell-tab[data-kind="inicio"] .shell-tab-name'); await win.waitForSelector('.hub-node');
  ok('Início volta a ter quatro planetas', (await win.locator('.hub-node').count()) === 4);

  // religar mostra a campanha
  await win.click('.hub-none .link-btn'); await win.waitForSelector('.rpg-switch');
  await win.locator('.rpg-switch input').check(); await win.click('.modal >> text=Concluir'); await sleep(300);
  await openArea(win, 'RPG'); await win.waitForSelector('.pd-row');
  ok('religar: a campanha continua lá', (await win.locator('.pd-row').allTextContents()).join('|').includes('Guardada'));

  // quem já tem campanhas: sem escolha guardada, o app liga sozinho
  await win.evaluate(() => { const p = JSON.parse(localStorage.getItem('cogito.prefs') || '{}'); delete p.rpg; localStorage.setItem('cogito.prefs', JSON.stringify(p)); });
  await win.reload(); await win.waitForSelector('.hub-node');
  await win.waitForFunction(() => JSON.parse(localStorage.getItem('cogito.prefs') || '{}').rpg !== undefined);
  await sleep(300);
  ok('já tem campanhas: RPG ligado sozinho na primeira abertura', (await pref()) === true && (await win.locator('.hub-node[data-pillar="rpg"]').count()) === 1);

  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));
  res.forEach((x) => console.log(x)); console.log('LOGS', JSON.stringify(logs));
  await app.close();
})().catch((e) => { res.forEach((x) => console.log(x)); console.error(e); process.exit(1); });
