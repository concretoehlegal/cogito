// 1.1-c: Memórias — notas em Markdown na pasta Memorias, com [[links]], "citado por", etiquetas, renomear que
// atualiza os links, favoritos e recentes, lixeira e uma nota criada fora do app lida como está (sem cabeçalho até editar).
const { launch, shot, openArquivos, S } = require('./lib.cjs');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
const fail = setTimeout(() => { console.log(res.join('\n')); console.error('tempo esgotado'); process.exit(1); }, 150000);
(async () => {
  fs.rmSync(S + '/datamem', { recursive: true, force: true });
  const dir = path.join(S, 'datamem/docs/Memorias');
  fs.mkdirSync(dir, { recursive: true });
  const fora = 'Escrita fora do app.\r\nSegunda linha com [[Ideias]].\r\n';
  fs.writeFileSync(path.join(dir, 'De fora.md'), fora);
  const { app, win, logs } = await launch('datamem');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1500, 940));
  await win.waitForSelector('.home h1');
  const read = (name) => fs.readFileSync(path.join(dir, name + '.md'), 'utf8');
  const has = (name) => fs.existsSync(path.join(dir, name + '.md'));
  const settle = async () => { await win.evaluate(() => window.__flushNote?.()); await sleep(1300); };

  // A área acende: planeta da Início e balão do alto.
  await win.waitForSelector('.hub-node[data-pillar="quadro"]');
  ok('planeta Quadro e Memórias aceso', !(await win.locator('.hub-node[data-pillar="quadro"].off').count()));
  await win.locator('.hub-node[data-pillar="quadro"]').click({ force: true }); await win.waitForSelector('.notes .note-row', { timeout: 5000 }).catch(() => {});
  ok('planeta abre a lista de notas', await win.locator('.note-row').count() === 1);
  await win.click('.shell-nav-item[data-nav="inicio"]'); await win.waitForSelector('.hub-node');
  // a lista monta antes de ler as notas: espera as linhas
  await win.click('.shell-nav-item[data-nav="quadro"]'); await win.waitForSelector('.notes .note-row', { timeout: 5000 }).catch(() => {});
  ok('balão Quadro abre a lista de notas', await win.locator('.note-row').count() === 1);
  ok('Quadros aparece ligado ao lado das Memórias', await win.locator('.hub-seg button[data-tab="quadros"]').isEnabled() && !(await win.locator('.hub-seg button[data-tab="quadros"]').textContent()).includes('1.1'));
  ok('nota de fora aparece com trecho', (await win.locator('.note-row .note-excerpt').textContent()).includes('Escrita fora do app'));

  // Nova nota: nome e texto com [[ sugerindo a nota existente.
  await win.click('.notes-actions button:has-text("Nova nota")'); await win.waitForSelector('.note-screen');
  await win.fill('.note-title', 'Ideias'); await win.press('.note-title', 'Enter'); await sleep(500);
  ok('renomear a nota nova grava Ideias.md', has('Ideias') && !has('Sem título'), fs.readdirSync(dir).join(' | '));
  await win.click('.note-text');
  await win.keyboard.type('# Plano\n\nVer **isto** e [[De');
  await win.waitForSelector('.note-suggest button'); await sleep(150);
  await shot(win, 'memorias-sugestao');
  ok('[[ sugere notas', (await win.locator('.note-suggest button').allTextContents()).some((t) => t.trim() === 'De fora'));
  await win.keyboard.press('Enter'); await win.keyboard.type('\n- [ ] tarefa\n[[Nova ligada]]');
  await win.keyboard.press('Escape');
  await settle();
  const ideias = read('Ideias');
  ok('texto gravado em Markdown com o link escolhido', ideias.includes('Ver **isto** e [[De fora]]') && ideias.includes('- [ ] tarefa'), JSON.stringify(ideias));
  ok('cabeçalho com id ao gravar', /^---\nid: nota-[0-9a-f]{12}\n/.test(ideias));

  // Etiquetas.
  await win.fill('.note-tags-edit input', 'projeto'); await win.press('.note-tags-edit input', 'Enter'); await settle();
  ok('etiqueta gravada no cabeçalho', /tags: \[projeto\]/.test(read('Ideias')), read('Ideias').split('\n').slice(0, 4).join('|'));

  // Painel: links desta nota (existente e ausente) e "citado por" na outra.
  const refs = await win.locator('.note-panel .note-ref').allTextContents();
  ok('painel lista os links desta nota', refs.some((t) => t.includes('De fora')) && refs.some((t) => t.includes('Nova ligada')), refs.join(' | '));
  ok('link sem nota marcado como ausente', await win.locator('.note-panel .note-ref.missing').count() === 1);

  // Ver: Markdown formatado; clicar no link abre a nota de fora (que cita Ideias).
  await win.keyboard.press('Control+e'); await win.waitForSelector('.note-md');
  ok('Ver mostra título e negrito', (await win.locator('.note-md h1').textContent()) === 'Plano' && (await win.locator('.note-md strong').textContent()) === 'isto');
  await shot(win, 'memorias-ver');
  await win.click('.note-md .note-link:has-text("De fora")'); await sleep(600);
  ok('link abre a outra nota', (await win.inputValue('.note-title')) === 'De fora');
  ok('citado por mostra Ideias', (await win.locator('.note-panel .note-ref').allTextContents()).some((t) => t.includes('Ideias')));
  ok('nota de fora continua sem cabeçalho só por abrir', read('De fora') === fora);
  ok('abas de documento: as duas notas', await win.locator('.shell-tab').count() >= 2);

  // Renomear Ideias atualiza o link em De fora (que ganha o cabeçalho, porque foi gravada pelo app).
  await win.click('.note-panel .note-ref:has-text("Ideias")'); await sleep(500);
  await win.fill('.note-title', 'Ideias soltas'); await win.press('.note-title', 'Enter'); await sleep(700);
  const df = read('De fora');
  ok('renomear atualiza os links nas outras notas', has('Ideias soltas') && df.includes('[[Ideias soltas]]') && !df.includes('[[Ideias]]'), JSON.stringify(df));
  ok('nota de fora mantém as quebras de linha do Windows', df.includes('\r\n') && !/[^\r]\n/.test(df));

  // Link ausente: clicar cria a nota.
  await win.keyboard.press('Control+e'); await sleep(200);
  if (!(await win.locator('.note-md').count())) await win.keyboard.press('Control+e');
  await win.click('.note-md .note-link.missing'); await sleep(700);
  ok('link ausente cria a nota', has('Nova ligada') && (await win.inputValue('.note-title')) === 'Nova ligada');

  // Lista: busca e filtro por etiqueta.
  await win.click('.shell-nav-item[data-nav="quadro"]'); await win.waitForSelector('.notes .note-row');
  ok('lista com as três notas', await win.locator('.note-row').count() === 3);
  await win.fill('.notes-search input', 'isto'); await sleep(150);
  ok('busca no texto', await win.locator('.note-row').count() === 1);
  await win.fill('.notes-search input', ''); await win.click('.notes-tags .note-tag:has-text("projeto")'); await sleep(150);
  ok('filtro por etiqueta', await win.locator('.note-row').count() === 1 && (await win.locator('.note-row .arq-title').textContent()) === 'Ideias soltas');
  await win.click('.notes-tags .note-tag:has-text("projeto")'); await sleep(150);
  await shot(win, 'memorias-lista');

  // Favorito e Recentes.
  await win.click('.note-row .fav-star[aria-label="Marcar Ideias soltas como favorito"]'); await sleep(400);
  await openArquivos(win, 'Favoritos'); await sleep(300);
  ok('nota nos Favoritos', (await win.locator('.arq-favoritos .arq-row').allTextContents()).some((t) => t.includes('Ideias soltas') && t.includes('Nota')));
  await openArquivos(win, 'Recentes'); await sleep(300);
  ok('notas nos Recentes', (await win.locator('.arq-recentes .arq-row').allTextContents()).filter((t) => t.includes('Nota')).length >= 3);

  // Excluir e restaurar.
  await win.click('.shell-nav-item[data-nav="quadro"]'); await win.waitForSelector('.notes .note-row');
  const row = win.locator('.note-row:has(.arq-title:text-is("Nova ligada"))');
  await row.locator('button[title="Opções da nota"]').click(); await win.click('.menu-item:has-text("Excluir")');
  await win.click('.modal button:has-text("Excluir nota")'); await sleep(600);
  ok('excluir tira o arquivo da pasta', !has('Nova ligada') && await win.locator('.note-row').count() === 2);
  await openArquivos(win, 'Lixeira'); await sleep(300);
  const lix = win.locator('.arq-lixeira .arq-row', { hasText: 'Nova ligada' });
  ok('nota na Lixeira', await lix.count() === 1 && (await lix.textContent()).includes('Nota'));
  await lix.locator('button:has-text("Restaurar")').click(); await sleep(600);
  ok('restaurar devolve o arquivo', has('Nova ligada'));

  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));

  // Fechar o app logo depois de digitar grava a nota (sem esperar a gravação automática).
  await win.click('.shell-nav-item[data-nav="quadro"]'); await win.waitForSelector('.notes .note-row');
  await win.click('.note-row:has(.arq-title:text-is("Nova ligada")) .note-open'); await win.waitForSelector('.note-screen');
  if (!(await win.locator('.note-text').count())) await win.keyboard.press('Control+e');
  await win.click('.note-text'); await win.keyboard.type('ULTIMA FRASE');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  let saved = false;
  for (let t = 0; t < 100 && !(saved = has('Nova ligada') && read('Nova ligada').includes('ULTIMA FRASE')); t++) await sleep(100);
  ok('fechar o app grava a nota pendente', saved);
  clearTimeout(fail);
  res.forEach((x) => console.log(x)); console.log('LOGS', JSON.stringify(logs));
  await app.close().catch(() => {});
})().catch((e) => { res.forEach((x) => console.log(x)); console.error(e); process.exit(1); });
