// ADR-018 e ADR-020: a shell em volta de todas as telas — barra superior com o Cogito, as áreas num balão e o tema
// (área de arrastar a janela); coluna à esquerda com as abas dos documentos abertos; barra de status com o salvamento
// do documento aberto; várias abas de livro e de campanha: trocar grava e reabre do disco, Ctrl+Tab / Ctrl+Shift+Tab /
// Ctrl+W, aba de livro apagado some.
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
  const active = async () => (await win.locator('.shell-tab.on').count()) ? win.locator('.shell-tab.on .shell-tab-name').textContent() : '';
  const nav = (id) => `.shell-nav-item[data-nav="${id}"]`;
  const navOn = () => win.locator('.shell-nav-item.on').getAttribute('data-nav');
  ok('Início: nenhuma aba aberta, Início marcada no balão', (await tabs()).length === 0 && (await navOn()) === 'inicio' && (await win.locator('.shell-side-hint').textContent()).startsWith('Nenhum documento aberto'));
  const items = await win.locator('.shell-nav-item').evaluateAll((els) => els.map((e) => e.dataset.nav + (e.getAttribute('aria-disabled') ? '·' : '')));
  ok('balão com as áreas (futuras apagadas), Arquivos e Configurações', items.join(' ') === 'inicio escrita quadro· financas· imagens· arquivos configuracoes', items.join(' '));
  const pill = await win.locator('.shell-nav').boundingBox();
  ok('balão centralizado no alto', Math.abs(pill.x + pill.width / 2 - 720) < 90 && pill.y < 20, JSON.stringify(pill));
  ok('conta local no pé da coluna das abas', (await win.locator('.shell-account').textContent()).includes('Uso local, sem conta'));
  ok('barra de status: sistema local e versão', (await win.locator('.shell-sys').textContent()).includes('Sistema local') && /^V\.\d+\.\d+\.\d+$/.test((await win.locator('.shell-ver').textContent()).trim()));
  const region = await win.evaluate(() => [getComputedStyle(document.querySelector('.shell-top')).webkitAppRegion, getComputedStyle(document.querySelector('.shell-theme')).webkitAppRegion, parseFloat(getComputedStyle(document.querySelector('.shell-top')).paddingRight)]);
  ok('barra superior arrasta a janela; botões não; espaço para os botões do Windows', region[0] === 'drag' && region[1] === 'no-drag' && region[2] >= 140, JSON.stringify(region));
  ok('sem a faixa de título antiga', (await win.locator('.titlestrip').count()) === 0);
  // pacotes JS na página (o Vite põe um <script> ou <link rel=modulepreload> para cada pacote que carrega)
  const chunks = () => win.evaluate(() => [...document.querySelectorAll('script[src], link[rel=modulepreload]')].map((e) => (e.src || e.href).split('/').pop()));
  ok('Escrita (editor e exportação) não carrega na Início', !(await chunks()).some((n) => n.startsWith('EditorScreen-')), (await chunks()).join(' '));
  ok('sem o trilho antigo', (await win.locator('.shell-rail').count()) === 0);

  // livro: abre numa aba; o salvamento aparece na barra de status; a aba fecha gravando
  await openArea(win, 'Escrita');
  await win.click('text=Novo livro >> nth=0'); await win.fill('.modal input', 'Diário de Bordo'); await win.click('.modal >> text=Criar livro');
  await win.waitForSelector('.page-content');
  ok('Escrita carrega ao abrir o livro', (await chunks()).some((n) => n.startsWith('EditorScreen-')));
  ok('livro abre numa aba ativa; Escrita marcada no balão', (await tabs()).join('|') === 'Diário de Bordo' && (await active()) === 'Diário de Bordo' && (await navOn()) === 'escrita');
  ok('salvamento na barra de status', /Salv/.test(await win.locator('.shell-info').textContent()));
  ok('Escritor sem o botão do logo no trilho', (await win.locator('.rail-logo').count()) === 0);
  await win.locator('.page-content').first().click(); await win.keyboard.press('Control+End'); await win.keyboard.type('Primeira anotação.');
  await shot(win, 'sh01-livro');
  await win.click('.shell-tab.on[data-kind="livro"] .shell-tab-x'); await win.waitForSelector('.home-head');
  const dir = path.join(data, 'docs', 'Livros'); const id = fs.readdirSync(dir)[0];
  const saved = fs.readFileSync(path.join(dir, id, 'livro.json'), 'utf8');
  ok('fechar a aba grava e volta à lista de livros', saved.includes('Primeira anotação.') && (await tabs()).length === 0 && (await win.locator('.hub-crumb').textContent()) === 'Escrita / Livros');

  // campanha: idem; Início no balão também guarda o documento
  await openArea(win, 'RPG');
  await win.click('text=Nova campanha >> nth=0'); await win.fill('.plan-dialog-form input >> nth=0', 'Mar de Névoa'); await win.click('.modal >> text=Criar campanha');
  await win.waitForSelector('.plan-screen');
  ok('campanha abre numa aba ativa; RPG marcado no balão', (await tabs()).join('|') === 'Mar de Névoa' && (await active()) === 'Mar de Névoa' && (await navOn()) === 'rpg');
  ok('Planejador sem "← Campanhas"', (await win.locator('.plan-top button:has-text("Campanhas")').count()) === 0);
  await win.click('.shell-theme'); await sleep(200);
  ok('tema troca também dentro de um documento', (await win.evaluate(() => document.documentElement.dataset.theme)) === 'light');
  await win.click('.shell-theme'); await sleep(200);

  // áreas futuras no balão só avisam
  await win.click(nav('financas'), { force: true }); await sleep(900);
  ok('área futura no balão só avisa', (await win.locator('.shell-say').textContent()) === '> finanças: em breve, na versão 1.2' && (await win.locator('.plan-screen').count()) === 1);
  await shot(win, 'sh02-campanha');
  const inicio = nav('inicio');
  await win.click(inicio); await win.waitForSelector('.hub-node');
  ok('Início no balão vai à constelação, grava a campanha e deixa a aba aberta', (await tabs()).join('|') === 'Mar de Névoa' && (await active()) === '' && (await win.locator('.hub-crumb').textContent()) === 'Início / Constelação');

  // várias abas: livro e campanha ao mesmo tempo; trocar grava e reabre do disco
  await openArea(win, 'Escrita'); await win.click('.book-card'); await win.waitForSelector('.page-content');
  ok('livro abre numa segunda aba', (await tabs()).join('|') === 'Mar de Névoa|Diário de Bordo' && (await active()) === 'Diário de Bordo');
  await win.locator('.page-content').first().click(); await win.keyboard.press('Control+End'); await win.keyboard.type(' Segunda anotação.');
  await win.click('.shell-tab[data-kind="campanha"] .shell-tab-name'); await win.waitForSelector('.plan-screen');
  ok('trocar para a campanha grava o livro no disco', fs.readFileSync(path.join(dir, id, 'livro.json'), 'utf8').includes('Segunda anotação.') && (await active()) === 'Mar de Névoa');
  await shot(win, 'sh03-duas-abas');
  await win.keyboard.press('Control+Tab'); await win.waitForSelector('.page-content'); await sleep(200);
  ok('Ctrl+Tab vai à próxima aba e o livro reabre com o texto', (await active()) === 'Diário de Bordo' && (await win.locator('.page-content').first().textContent()).includes('Segunda anotação.'));
  await win.keyboard.press('Control+Tab'); await win.waitForSelector('.hub-node'); await sleep(200);
  ok('Ctrl+Tab depois da última volta à Início', (await active()) === '' && (await tabs()).length === 2 && (await navOn()) === 'inicio');
  await win.keyboard.press('Control+Shift+Tab'); await win.waitForSelector('.page-content'); await sleep(200);
  ok('Ctrl+Shift+Tab vai para a última aba', (await active()) === 'Diário de Bordo');
  await win.keyboard.press('Control+w'); await win.waitForSelector('.book-grid'); await sleep(200);
  ok('Ctrl+W fecha a aba ativa e volta à lista de livros', (await tabs()).join('|') === 'Mar de Névoa' && (await active()) === '' && (await win.locator('.hub-crumb').textContent()) === 'Escrita / Livros');

  // livro apagado com a aba aberta: a aba sai
  await win.click('.book-card'); await win.waitForSelector('.page-content'); await win.click(nav('escrita')); await win.waitForSelector('.book-grid');
  await win.locator('.book-card .icon-btn').first().click({ force: true }); await win.click('[role="menuitem"]:has-text("Excluir")');
  await win.click('.modal button:has-text("Excluir livro")'); await sleep(800);
  ok('livro apagado: a aba dele some', (await tabs()).join('|') === 'Mar de Névoa', (await tabs()).join('|'));
  await win.click('.shell-tab[data-kind="campanha"] .shell-tab-name'); await win.waitForSelector('.plan-screen');
  await win.click(nav('escrita')); await win.waitForSelector("h2:has-text(\"Meus livros\")");
  ok('Escrita no balão vai aos livros e a campanha continua na aba', (await win.locator('.hub-crumb').textContent()) === 'Escrita / Livros' && (await tabs()).join('|') === 'Mar de Névoa' && (await active()) === '' && (await navOn()) === 'escrita');
  await win.click(nav('arquivos')); await win.waitForSelector('.arq-recentes');
  ok('Arquivos no balão abre Recentes', (await navOn()) === 'arquivos');
  await win.click(nav('configuracoes')); await win.waitForSelector('.rpg-switch');
  ok('Configurações no balão abre a janela', (await win.locator('.modal').count()) === 1);
  await win.keyboard.press('Escape');

  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));
  res.forEach((x) => console.log(x)); console.log('LOGS', JSON.stringify(logs));
  await app.close();
})().catch((e) => { res.forEach((x) => console.log(x)); console.error(e); process.exit(1); });
