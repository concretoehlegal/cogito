// 1.1-d: Quadros — quadros livres em Quadros/quadro-<id>/quadro.json: cartão simples escrito no quadro, cartão de nota
// ligado ao .md (painel Notas: clicar e arrastar), "Transformar em nota", [[links]] que abrem notas, dois cliques que
// abrem a nota, excluir e desfazer, nota excluída e restaurada, lista, favoritos, recentes, lixeira e fechar gravando.
const { launch, shot, openArquivos, S } = require('./lib.cjs');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
const fail = setTimeout(() => { console.log(res.join('\n')); console.error('tempo esgotado'); process.exit(1); }, 170000);
(async () => {
  fs.rmSync(S + '/dataqd', { recursive: true, force: true });
  const mem = path.join(S, 'dataqd/docs/Memorias');
  fs.mkdirSync(mem, { recursive: true });
  fs.writeFileSync(path.join(mem, 'Ideias.md'), '---\nid: nota-0000000000a1\ntags: [viagem]\n---\nRoteiro pelo litoral.\n');
  fs.writeFileSync(path.join(mem, 'Compras.md'), 'Lista da feira.\n');
  const { app, win, logs } = await launch('dataqd');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1500, 940));
  await win.waitForSelector('.home h1');
  const qdir = path.join(S, 'dataqd/docs/Quadros');
  const boardId = () => (fs.existsSync(qdir) ? fs.readdirSync(qdir).filter((d) => /^quadro-[0-9a-f]{12}$/.test(d)) : []);
  const board = (id) => JSON.parse(fs.readFileSync(path.join(qdir, id, 'quadro.json'), 'utf8'));
  const settle = async () => { await sleep(1300); };
  const nodes = (id, type) => board(id).nodes.filter((n) => !type || n.type === type);

  // Lista: a seção Quadros da área acende.
  await win.click('.shell-nav-item[data-nav="quadro"]'); await win.waitForSelector('.hub-seg button[data-tab="quadros"]');
  ok('seção Quadros ligada', !(await win.locator('.hub-seg button[data-tab="quadros"]').isDisabled()));
  await win.click('.hub-seg button[data-tab="quadros"]'); await win.waitForSelector('.boards');
  ok('sem quadros: aviso com o botão', await win.locator('.boards .empty-state').count() === 1);
  await win.click('.boards .home-head button:has-text("Novo quadro")'); await win.waitForSelector('.qd-screen');
  const [id] = boardId();
  ok('Novo quadro grava Quadros/quadro-<id>/quadro.json', !!id && board(id).name === 'Novo quadro', boardId().join());
  ok('aba do quadro aberta', await win.locator(`.shell-tab[data-kind="quadro"]`).count() === 1);
  await win.fill('.qd-name', 'Viagem'); await win.press('.qd-name', 'Enter'); await sleep(500);
  ok('renomear grava o nome', board(id).name === 'Viagem');
  ok('aba com o nome novo', (await win.locator('.shell-tab[data-kind="quadro"]').textContent()).includes('Viagem'));

  // Cartão simples: dois cliques no fundo, escrever no quadro.
  const cv = await win.locator('.plan-canvas').boundingBox();
  await win.mouse.dblclick(cv.x + 200, cv.y + 200); await win.waitForSelector('textarea.pn-cardtext');
  await win.keyboard.type('Ver o mapa de [[Ideias]]'); await win.keyboard.press('Escape'); await settle();
  const c1 = nodes(id, 'nota')[0];
  ok('cartão simples com o texto no quadro.json', c1 && c1.body === 'Ver o mapa de [[Ideias]]', JSON.stringify(nodes(id)));
  ok('cartão mostra o link formatado', await win.locator(`.pn-node[data-id="${c1.id}"] .qd-link`).count() === 1);

  // Painel Notas: clicar põe a nota no centro; arrastar põe onde soltou.
  await win.waitForSelector('.qd-panel .qd-note-item');
  ok('painel lista as notas', (await win.locator('.qd-panel .qd-note-item').allTextContents()).map((t) => t.trim()).join('|') === 'Compras|Ideias');
  await win.click('.qd-note-item:has-text("Ideias")'); await settle();
  const m1 = nodes(id, 'memoria')[0];
  ok('clicar põe um cartão ligado à nota (só o id)', m1 && m1.note === 'nota-0000000000a1' && !m1.body, JSON.stringify(m1));
  ok('cartão de nota mostra nome, trecho e etiqueta', (await win.locator(`.pn-node[data-id="${m1.id}"]`).textContent()).includes('Roteiro pelo litoral') && (await win.locator(`.pn-node[data-id="${m1.id}"] .qd-tags`).textContent()) === '#viagem');
  ok('nota no quadro fica marcada no painel', await win.locator('.qd-note-item.on:has-text("Ideias")').count() === 1);
  await win.dragAndDrop('.qd-note-item:has-text("Compras")', '.plan-canvas', { targetPosition: { x: 650, y: 520 } }); await settle();
  const m2 = nodes(id, 'memoria').find((n) => n.note !== 'nota-0000000000a1');
  ok('arrastar do painel põe a nota onde soltou', !!m2 && Math.abs(m2.x + m2.w / 2 - 650) < 5 && Math.abs(m2.y + m2.h / 2 - 520) < 5, JSON.stringify(m2));
  ok('nota de fora não ganha cabeçalho só por ir ao quadro', fs.readFileSync(path.join(mem, 'Compras.md'), 'utf8') === 'Lista da feira.\n');
  await shot(win, 'quadro-viagem');

  // Excluir e desfazer.
  await win.click(`.pn-node[data-id="${m2.id}"]`); await win.keyboard.press('Delete'); await settle();
  ok('Delete tira o cartão', !nodes(id).some((n) => n.id === m2.id));
  await win.keyboard.press('Control+z'); await settle();
  ok('Ctrl+Z devolve o cartão', nodes(id).some((n) => n.id === m2.id));

  // [[link]] num cartão abre a nota das Memórias, na aba dela; voltar à aba do quadro.
  await win.click(`.pn-node[data-id="${c1.id}"] .qd-link`); await win.waitForSelector('.note-screen');
  ok('[[link]] do cartão abre a nota', (await win.inputValue('.note-title')) === 'Ideias');
  await win.click('.note-text'); await win.keyboard.press('Control+End'); await win.keyboard.type(' Praias do sul.'); await sleep(1200);
  await win.click('.shell-tab[data-kind="quadro"] .shell-tab-name'); await win.waitForSelector('.qd-screen'); await sleep(500);
  ok('cartão de nota mostra o texto novo da nota', (await win.locator(`.pn-node[data-id="${m1.id}"]`).textContent()).includes('Praias do sul'));
  await win.dblclick(`.pn-node[data-id="${m1.id}"]`); await win.waitForSelector('.note-screen');
  ok('dois cliques no cartão de nota abrem a nota', (await win.inputValue('.note-title')) === 'Ideias');
  await win.click('.shell-tab[data-kind="quadro"] .shell-tab-name'); await win.waitForSelector('.qd-screen'); await sleep(400);

  // Transformar em nota.
  await win.click(`.pn-node[data-id="${c1.id}"]`, { position: { x: 20, y: 60 } });
  await win.click('.qd-sel button:has-text("Transformar em nota")'); await settle();
  const conv = nodes(id).find((n) => n.id === c1.id);
  const made = fs.readdirSync(mem).find((f) => f.startsWith('Ver o mapa de'));
  ok('Transformar em nota cria o .md com o texto do cartão', !!made && fs.readFileSync(path.join(mem, made), 'utf8').includes('Ver o mapa de [[Ideias]]'), fs.readdirSync(mem).join(' | '));
  ok('o cartão vira cartão de nota', conv.type === 'memoria' && /^nota-[0-9a-f]{12}$/.test(conv.note) && conv.body === '', JSON.stringify(conv));

  // Nota excluída: o cartão avisa; restaurada: religa.
  await win.click('.shell-nav-item[data-nav="quadro"]'); await win.waitForSelector('.notes .note-row');
  await win.click('.note-row:has(.arq-title:text-is("Ideias")) button[title="Opções da nota"]'); await win.click('[role="menuitem"]:has-text("Excluir")');
  await win.click('.modal button:has-text("Excluir nota")'); await sleep(600);
  await win.click('.shell-tab[data-kind="quadro"] .shell-tab-name'); await win.waitForSelector('.qd-screen'); await sleep(600);
  ok('nota excluída: cartão avisa', (await win.locator(`.pn-node[data-id="${m1.id}"] .qd-note.missing`).count()) === 1);
  await openArquivos(win, 'Lixeira'); await sleep(300);
  await win.locator('.arq-lixeira .arq-row', { hasText: 'Ideias' }).locator('button:has-text("Restaurar")').click(); await sleep(600);
  await win.click('.shell-tab[data-kind="quadro"] .shell-tab-name'); await win.waitForSelector('.qd-screen'); await sleep(600);
  ok('nota restaurada: cartão religado', (await win.locator(`.pn-node[data-id="${m1.id}"] .qd-note.missing`).count()) === 0 && (await win.locator(`.pn-node[data-id="${m1.id}"]`).textContent()).includes('Ideias'));

  // Lista, favoritos, recentes, duplicar, lixeira.
  await win.click('.shell-nav-item[data-nav="quadro"]'); await win.click('.hub-seg button[data-tab="quadros"]'); await win.waitForSelector('.boards .board-row');
  ok('lista com o quadro e a contagem', (await win.locator('.board-row').textContent()).includes('Viagem') && (await win.locator('.board-row .arq-kind').textContent()).includes('3 notas'), await win.locator('.board-row .arq-kind').textContent());
  await win.click('.board-row .fav-star'); await sleep(400);
  await openArquivos(win, 'Favoritos'); await sleep(300);
  ok('quadro nos Favoritos', (await win.locator('.arq-favoritos .arq-row').allTextContents()).some((t) => t.includes('Viagem') && t.includes('Quadro')));
  await openArquivos(win, 'Recentes'); await sleep(300);
  ok('quadro nos Recentes', (await win.locator('.arq-recentes .arq-row').allTextContents()).some((t) => t.includes('Viagem') && t.includes('Quadro')));
  await win.click('.shell-nav-item[data-nav="quadro"]'); await win.click('.hub-seg button[data-tab="quadros"]'); await win.waitForSelector('.boards .board-row');
  await win.click('.board-row button[title="Opções do quadro"]'); await win.click('[role="menuitem"]:has-text("Duplicar")'); await sleep(700);
  ok('duplicar cria a cópia', boardId().length === 2 && (await win.locator('.board-row').count()) === 2);
  const copyId = boardId().find((x) => x !== id);
  await win.click(`.board-row[data-id="${copyId}"] button[title="Opções do quadro"]`); await win.click('[role="menuitem"]:has-text("Excluir")');
  await win.click('.modal button:has-text("Excluir quadro")'); await sleep(600);
  ok('excluir tira a pasta do quadro', boardId().length === 1 && (await win.locator('.board-row').count()) === 1);
  await openArquivos(win, 'Lixeira'); await sleep(300);
  const lix = win.locator('.arq-lixeira .arq-row', { hasText: 'Viagem (cópia)' });
  ok('quadro na Lixeira', await lix.count() === 1 && (await lix.textContent()).includes('Quadro'));
  await lix.locator('button:has-text("Restaurar")').click(); await sleep(600);
  ok('restaurar devolve o quadro', boardId().length === 2);

  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));

  // Fechar o app logo depois de mexer grava o quadro.
  await win.click('.shell-tab[data-kind="quadro"] .shell-tab-name'); await win.waitForSelector('.qd-screen'); await sleep(400);
  const before = nodes(id).length;
  await win.click('.qd-tool:has-text("Cartão")'); await win.waitForSelector('textarea.pn-cardtext'); await win.keyboard.type('ULTIMO CARTAO');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  let saved = false;
  for (let t = 0; t < 100 && !(saved = nodes(id).length === before + 1 && nodes(id).some((n) => n.body === 'ULTIMO CARTAO')); t++) await sleep(100);
  ok('fechar o app grava o quadro pendente', saved);
  clearTimeout(fail);
  res.forEach((x) => console.log(x)); console.log('LOGS', JSON.stringify(logs));
  await app.close().catch(() => {});
})().catch((e) => { res.forEach((x) => console.log(x)); console.error(e); process.exit(1); });
