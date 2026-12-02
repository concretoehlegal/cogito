// 1.0-c (ADR-018): a shell em volta de todas as telas — barra superior com o Cogito, abas e tema (área de arrastar a
// janela), barra de status com o salvamento do documento aberto; abas de livro e de campanha que fecham gravando.
const { launch, shot, openArea, S } = require('./lib.cjs');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
(async () => {
  fs.rmSync(S + '/datash', { recursive: true, force: true });
  const { app, win, logs, data } = await launch('datash');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1440, 900));
  await win.waitForSelector('.shell-top'); await win.waitForSelector('.hub-node');
  const tabs = () => win.locator('.shell-tab .shell-tab-name').allTextContents();
  const active = () => win.locator('.shell-tab.on .shell-tab-name').textContent();
  ok('Início: uma aba, ativa', (await tabs()).join('|') === '[~] Início' && (await active()) === '[~] Início');
  ok('barra de status: sistema local e versão', (await win.locator('.shell-sys').textContent()).includes('Sistema local') && /^V\.\d+\.\d+\.\d+$/.test((await win.locator('.shell-ver').textContent()).trim()));
  const region = await win.evaluate(() => [getComputedStyle(document.querySelector('.shell-top')).webkitAppRegion, getComputedStyle(document.querySelector('.shell-theme')).webkitAppRegion, parseFloat(getComputedStyle(document.querySelector('.shell-top')).paddingRight)]);
  ok('barra superior arrasta a janela; botões não; espaço para os botões do Windows', region[0] === 'drag' && region[1] === 'no-drag' && region[2] >= 140, JSON.stringify(region));
  ok('sem a faixa de título antiga', (await win.locator('.titlestrip').count()) === 0);

  // livro: abre numa aba; o salvamento aparece na barra de status; a aba fecha gravando
  await openArea(win, 'Escrita');
  await win.click('text=Novo livro >> nth=0'); await win.fill('.modal input', 'Diário de Bordo'); await win.click('.modal >> text=Criar livro');
  await win.waitForSelector('.page-content');
  ok('livro abre numa aba ativa', (await tabs()).join('|') === '[~] Início|[#] Diário de Bordo' && (await active()) === '[#] Diário de Bordo');
  ok('salvamento na barra de status', /Salv/.test(await win.locator('.shell-info').textContent()));
  ok('Escritor sem o botão do logo no trilho', (await win.locator('.rail-logo').count()) === 0);
  await win.locator('.page-content').first().click(); await win.keyboard.press('Control+End'); await win.keyboard.type('Primeira anotação.');
  await shot(win, 'sh01-livro');
  await win.click('.shell-tab[data-tab="livro"] .shell-tab-x'); await win.waitForSelector('.home-head');
  const dir = path.join(data, 'docs', 'Livros'); const id = fs.readdirSync(dir)[0];
  const saved = fs.readFileSync(path.join(dir, id, 'livro.json'), 'utf8');
  ok('fechar a aba grava e volta à lista de livros', saved.includes('Primeira anotação.') && (await tabs()).length === 1 && (await win.locator('.hub-crumb').textContent()) === 'Escrita / Livros');

  // campanha: idem; a aba Início também fecha o documento
  await openArea(win, 'RPG');
  await win.click('text=Nova campanha >> nth=0'); await win.fill('.plan-dialog-form input >> nth=0', 'Mar de Névoa'); await win.click('.modal >> text=Criar campanha');
  await win.waitForSelector('.plan-screen');
  ok('campanha abre numa aba ativa', (await tabs()).join('|') === '[~] Início|[&] Mar de Névoa' && (await active()) === '[&] Mar de Névoa');
  ok('Planejador sem "← Campanhas"', (await win.locator('.plan-top button:has-text("Campanhas")').count()) === 0);
  await win.click('.shell-theme'); await sleep(200);
  ok('tema troca também dentro de um documento', (await win.evaluate(() => document.documentElement.dataset.theme)) === 'light');
  await win.click('.shell-theme'); await sleep(200);
  await shot(win, 'sh02-campanha');
  await win.click('.shell-tab[data-tab="inicio"] .shell-tab-name'); await win.waitForSelector('.pd-row');
  ok('aba Início fecha a campanha e volta às campanhas', (await tabs()).length === 1 && (await win.locator('.hub-crumb').textContent()) === 'RPG / Campanhas');
  await win.click('.shell-tab[data-tab="inicio"] .shell-tab-name'); await win.waitForSelector('.hub-node');
  ok('aba Início, já na Início, volta à constelação', (await win.locator('.hub-crumb').textContent()) === 'Início / Constelação');

  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));
  res.forEach((x) => console.log(x)); console.log('LOGS', JSON.stringify(logs));
  await app.close();
})().catch((e) => { res.forEach((x) => console.log(x)); console.error(e); process.exit(1); });
