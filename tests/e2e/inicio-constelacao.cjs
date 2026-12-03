// 1.0-b2 (ADR-017): o app abre na Início em constelação; o Cogito segue o mouse; planetas abrem Escrita e RPG;
// pilares futuros não abrem nada; [T] troca o tema; quadro estreito vira lista; nada se sobrepõe.
const { launch, shot, enableRpg, waitPref, S } = require('./lib.cjs');
const fs = require('fs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
(async () => {
  fs.rmSync(S + '/datain', { recursive: true, force: true });
  const { app, win, logs } = await launch('datain');
  const size = (w, h) => app.evaluate(({ BrowserWindow }, s) => BrowserWindow.getAllWindows()[0].setSize(s[0], s[1]), [w, h]);
  await size(1600, 960);
  await win.waitForSelector('.hub-node'); await sleep(500);
  const crumb = () => win.locator('.hub-crumb').textContent();
  const say = async () => { await sleep(200); return win.locator('.shell-say').textContent(); };
  ok('abre na Início', (await crumb()) === 'Início');
  await waitPref(win, 'rpg');
  ok('pasta nova: RPG desligado, quatro planetas', (await win.locator('.hub-node').count()) === 4 && (await win.locator('.hub-node[data-pillar="rpg"]').count()) === 0);
  await enableRpg(win); await win.waitForSelector('.hub-node'); await sleep(500);
  ok('cinco planetas, três ainda indisponíveis', (await win.locator('.hub-node').count()) === 5 && (await win.locator('.hub-node.off').count()) === 3);
  ok('indisponíveis com a versão prevista', (await win.locator('.hub-node.off .hub-card em').allTextContents()).join('|') === 'Em breve / v1.1|Em breve / v1.2|Em breve / v1.3');
  ok('Cogito no centro e como logo', (await win.locator('.hub-cogito canvas').count()) === 1 && (await win.locator('.shell-logo canvas').count()) === 1);

  // nada se sobrepõe na tela de verdade
  const overlaps = async () => win.evaluate(() => {
    const els = [...document.querySelectorAll('.hub-cogito, .hub-node')].map((e) => [e.dataset.pillar || 'cogito', ...[...e.children].map((c) => c.getBoundingClientRect())]);
    const boxes = els.flatMap(([n, ...rs]) => rs.map((r) => ({ n, r })));
    const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const out = [];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (boxes[i].n !== boxes[j].n && hit(boxes[i].r, boxes[j].r)) out.push(`${boxes[i].n}×${boxes[j].n}`);
    const st = document.querySelector('.hub-stage').getBoundingClientRect();
    for (const { n, r } of boxes) if (r.left < st.left || r.right > st.right || r.top < st.top || r.bottom > st.bottom) out.push(`${n} fora`);
    return out;
  });
  const o1 = await overlaps(); ok('1600×960: nada por cima de nada, tudo dentro do quadro', !o1.length, o1.join(' '));

  // o olhar segue o mouse (coluna média dos pixels escuros da pupila)
  const pupil = () => win.evaluate(() => { const c = document.querySelector('.hub-cogito canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] < 40 && d[i + 1] < 40 && d[i + 2] < 40) { s += (i / 4) % c.width; n++; } return n ? s / n : -1; });
  const cb = await win.locator('.hub-cogito canvas').boundingBox();
  await win.mouse.move(cb.x - 500, cb.y + cb.height / 2); await sleep(350); const pl = await pupil();
  await win.mouse.move(cb.x + cb.width + 500, cb.y + cb.height / 2); await sleep(350); const pr = await pupil();
  ok('Cogito segue o mouse com o olhar', pr > pl + 2, `${pl.toFixed(1)} → ${pr.toFixed(1)}`);
  await shot(win, 'in01-inicio-escuro');

  // planeta indisponível: explica e não abre
  await win.locator('.hub-node[data-pillar="financas"]').hover();
  ok('passar o mouse destaca a ligação', (await win.locator('.hub-links path.hot').count()) === 1);
  await win.locator('.hub-node[data-pillar="financas"]').click({ force: true });
  ok('Finanças ainda não abre e diz quando chega', (await crumb()) === 'Início' && (await say()) === 'Finanças chega na versão 1.2');
  await shot(win, 'in02-indisponivel');

  // Escrita e RPG abrem as listas; dá para voltar
  await win.locator('.hub-node[data-pillar="escrita"]').click(); await win.waitForSelector('.home-head');
  ok('planeta Escrita abre a lista de livros', (await crumb()) === 'Escrita' && (await win.locator('text=Novo livro').count()) >= 1 && (await say()) === 'Abrindo Escrita');
  await win.click('.shell-nav-item[data-nav="inicio"]'); await win.waitForSelector('.hub-node');
  ok('Início no balão volta à constelação', (await crumb()) === 'Início');
  await win.locator('.hub-node[data-pillar="rpg"]').click(); await win.waitForSelector('.pd-head');
  ok('planeta RPG abre as campanhas, com o destaque do RPG', (await crumb()) === 'RPG' && (await win.evaluate(() => document.documentElement.dataset.module)) === 'rpg');
  await win.click('.shell-nav-item[data-nav="inicio"]'); await win.waitForSelector('.hub-node');
  ok('na Início o destaque do RPG sai', (await win.evaluate(() => document.documentElement.dataset.module)) === undefined);
  await win.locator('.hub-node[data-pillar="escrita"]').hover();
  ok('a dica do planeta aparece na barra de status', (await say()) === 'Abrir Escrita · Livros / Textos');
  await win.click('.shell-nav-item[data-nav="escrita"]'); await win.waitForSelector('.home-head');
  ok('ao sair da Início a dica some da barra de status', (await say()) === 'Pronto');
  await win.click('.shell-nav-item[data-nav="inicio"]'); await win.waitForSelector('.hub-node');

  // [T] troca o tema e a troca é lembrada (preferência que já existia)
  await win.mouse.click(5, 300); await win.keyboard.press('t'); await sleep(300);
  ok('[T] troca para o tema claro', (await win.evaluate(() => document.documentElement.dataset.theme)) === 'light' && (await win.locator('.shell-theme').getAttribute('aria-label')).includes('claro'));
  ok('fundo cinza bem claro no tema claro (ADR-019)', (await win.evaluate(() => getComputedStyle(document.querySelector('.hub')).backgroundColor)) === 'rgb(243, 243, 241)');
  ok('a constelação continua em fonte monoespaçada; o título em Inter', await win.evaluate(() => getComputedStyle(document.querySelector('.hub-stage')).fontFamily.includes('IBM Plex Mono') && getComputedStyle(document.querySelector('.hub-crumb')).fontFamily.startsWith('"Inter Variable"')));
  ok('sem a navegação lateral antiga (o balão do alto faz esse papel)', (await win.locator('.hub-side, .hub-nav').count()) === 0);
  await shot(win, 'in03-inicio-claro');
  await win.keyboard.press('t'); await sleep(200);
  ok('[T] de novo volta ao escuro', (await win.evaluate(() => document.documentElement.dataset.theme)) === 'dark');

  // sempre abre na Início, mesmo saindo da lista de livros
  await win.click('.shell-nav-item[data-nav="escrita"]'); await win.waitForSelector('.home-head');
  await win.reload(); await win.waitForSelector('.hub-node');
  ok('reabrir volta à Início (a área não é lembrada)', (await crumb()) === 'Início');

  // janelas menores
  await size(1280, 800); await sleep(600);
  const o2 = await overlaps(); ok('1280×800: constelação sem sobreposição', !o2.length && !(await win.locator('.hub-board.list').count()), o2.join(' '));
  await size(820, 900); await sleep(600);
  const o4 = await overlaps(); ok('820×900 (largura mínima, sem a barra lateral): constelação sem sobreposição', !o4.length && !(await win.locator('.hub-board.list').count()), o4.join(' '));
  await size(1000, 560); await sleep(600);
  ok('janela baixa: lista vertical que rola', (await win.locator('.hub-board.list').count()) === 1 && (await win.evaluate(() => { const s = document.querySelector('.hub-stage'); return s.scrollHeight > s.clientHeight; })));
  const o3 = await overlaps(); ok('lista sem sobreposição', !o3.filter((x) => !x.endsWith('fora')).length, o3.join(' '));
  await shot(win, 'in04-lista');

  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));
  res.forEach((x) => console.log(x)); console.log('LOGS', JSON.stringify(logs));
  await app.close();
})().catch((e) => { res.forEach((x) => console.log(x)); console.error(e); process.exit(1); });
