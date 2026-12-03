// 1.0-e: Recentes e Favoritos — livros e campanhas juntos, do registro de objetos; estrela nos cartões e nas linhas;
// abrir pela lista; campanhas só com o RPG ligado; favoritos continuam depois de reabrir o app.
const { launch, shot, openArea, S } = require('./lib.cjs');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
(async () => {
  fs.rmSync(S + '/dataarq', { recursive: true, force: true });
  let { app, win, logs, data } = await launch('dataarq');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1440, 900));
  await win.waitForSelector('.hub-node');
  const inicio = '.shell-tab[data-kind="inicio"] .shell-tab-name';
  const rows = () => win.locator('.arq-row .arq-title').allTextContents();
  const nav = async (label) => { await win.click(`.hub-nav:has-text("${label}")`); await sleep(400); };

  await openArea(win, 'Escrita');
  await win.click('text=Novo livro >> nth=0'); await win.fill('.modal input', 'Livro A'); await win.click('.modal >> text=Criar livro');
  await win.waitForSelector('.page-content'); await win.click(inicio); await win.waitForSelector('.book-grid');
  await openArea(win, 'RPG');
  await win.click('text=Nova campanha >> nth=0'); await win.fill('.plan-dialog-form input >> nth=0', 'Camp B'); await win.click('.modal >> text=Criar campanha');
  await win.waitForSelector('.plan-screen'); await win.click(inicio); await win.waitForSelector('.pd-row');

  await nav('Recentes');
  ok('Recentes: livro e campanha, o mais recente primeiro', (await win.locator('.hub-crumb').textContent()) === 'Arquivos / Recentes' && (await rows()).join('|') === 'Camp B|Livro A', (await rows()).join('|'));
  await nav('Favoritos');
  ok('Favoritos começa vazio', (await rows()).length === 0 && (await win.locator('.arq-empty').count()) === 1);

  // estrela no cartão do livro e na linha da campanha
  await openArea(win, 'Escrita');
  await win.click('.book-card .fav-star'); await sleep(300);
  ok('estrela no cartão marca o livro', (await win.locator('.book-card .fav-star').getAttribute('aria-pressed')) === 'true');
  await nav('Favoritos');
  ok('Favoritos mostra o livro', (await rows()).join('|') === 'Livro A');
  await openArea(win, 'RPG'); await win.click('.pd-row .fav-star'); await sleep(300);
  await nav('Favoritos');
  ok('Favoritos com livro e campanha, em ordem alfabética', (await rows()).join('|') === 'Camp B|Livro A', (await rows()).join('|'));
  await shot(win, 'ar01-favoritos');

  // abrir pela lista; trilho leva a Recentes sem fechar a aba
  await win.click('.arq-row[data-kind="campanha"] .arq-open'); await win.waitForSelector('.plan-screen');
  ok('clicar na lista abre a campanha na aba', (await win.locator('.shell-tab.on .shell-tab-name').textContent()) === '[&] Camp B');
  await win.click('.shell-rail-item:has-text("[@]")'); await win.waitForSelector('.arq-recentes');
  ok('[@] no trilho vai a Recentes e a aba continua', (await win.locator('.shell-tab[data-kind="campanha"]').count()) === 1 && (await rows())[0] === 'Camp B');

  // RPG desligado: campanhas somem das listas
  await win.evaluate(() => { const p = JSON.parse(localStorage.getItem('cogito.prefs') || '{}'); localStorage.setItem('cogito.prefs', JSON.stringify({ ...p, rpg: false })); });
  await win.reload(); await win.waitForSelector('.hub-node'); await nav('Favoritos');
  ok('RPG desligado: só o livro nos Favoritos', (await rows()).join('|') === 'Livro A');

  // reabrir o app: favoritos continuam (estado em .cogito/estado.json)
  await app.close();
  ({ app, win, logs, data } = await launch('dataarq'));
  await win.waitForSelector('.hub-node'); await nav('Favoritos');
  const st = JSON.parse(fs.readFileSync(path.join(data, 'docs', '.cogito', 'estado.json'), 'utf8'));
  ok('favoritos continuam depois de reabrir o app', (await rows()).join('|') === 'Livro A' && Object.keys(st.favorites).length === 2);
  await nav('Recentes');
  ok('Recentes também continuam', (await rows()).join('|') === 'Livro A');

  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));
  res.forEach((x) => console.log(x)); console.log('LOGS', JSON.stringify(logs));
  await app.close();
})().catch((e) => { res.forEach((x) => console.log(x)); console.error(e); process.exit(1); });
