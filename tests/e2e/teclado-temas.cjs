// 1.0-c (ADR-018): tudo da shell alcançável pelo teclado com foco visível; Ctrl+. recolhe e mostra o painel direito
// no Escritor e no Planejador; a shell nos temas claro e escuro.
const { launch, shot, openArea, S } = require('./lib.cjs');
const fs = require('fs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
(async () => {
  fs.rmSync(S + '/datakb', { recursive: true, force: true });
  const { app, win, logs } = await launch('datakb');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1440, 900));
  await win.waitForSelector('.hub-node'); await sleep(400);

  // Tab percorre a Início; cada parada muda de aparência ao receber o foco (foco visível)
  const look = (el) => {
    const parts = [el, el.querySelector('.hub-card')].filter(Boolean).map((e) => { const s = getComputedStyle(e); return [s.outlineStyle, s.outlineColor, s.outlineWidth, s.borderTopColor, s.backgroundColor, s.boxShadow, s.color, s.transform].join(';'); });
    return parts.join('|');
  };
  await win.mouse.move(1430, 890); await sleep(100); // o ponteiro fora dos planetas (o hover tem o mesmo visual do foco)
  const stops = []; let prev = null; let prevLook = ''; let prevName = '';
  for (let i = 0; i < 30; i++) {
    await win.keyboard.press('Tab'); await sleep(60);
    const h = await win.evaluateHandle(() => document.activeElement);
    const name = await h.evaluate((el) => `${el.className}:${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24)}`);
    if (prev) stops.push({ name: prevName, visible: (await prev.evaluate(look)) !== prevLook });
    prev = h; prevLook = await h.evaluate(look); prevName = name;
  }
  const classes = stops.map((s) => s.name.split(':')[0].split(' '));
  ok('Tab alcança o balão, tema, botões e planetas', ['shell-nav-item', 'shell-theme', 'btn', 'hub-node'].every((k) => classes.some((c) => c.includes(k))), [...new Set(classes.map((c) => c[0]))].join(' '));
  const hidden = stops.filter((s) => !s.visible);
  ok('toda parada do Tab tem foco visível', !hidden.length, hidden.map((s) => s.name).join(' / '));
  await win.keyboard.press('Escape');

  // Ctrl+. no Planejador e no Escritor
  await openArea(win, 'RPG');
  await win.click('text=Nova campanha >> nth=0'); await win.fill('.plan-dialog-form input >> nth=0', 'Teclado'); await win.click('.modal >> text=Criar campanha');
  await win.waitForSelector('.plan-screen'); await win.click('.plan-canvas', { position: { x: 200, y: 200 } });
  await win.keyboard.press('Control+.'); await sleep(200);
  ok('Planejador: Ctrl+. recolhe o painel', (await win.locator('.plan-panel').count()) === 0 && (await win.locator('.panel-toggle-r').getAttribute('aria-expanded')) === 'false' && (await win.locator('.panel-toggle-r').textContent()) === 'Painel');
  await win.click('.panel-toggle-r'); await sleep(200);
  ok('Planejador: o botão Painel mostra o painel de novo', (await win.locator('.plan-panel').count()) === 1 && (await win.locator('.panel-toggle-r').getAttribute('aria-expanded')) === 'true');
  await win.click('.shell-theme'); await sleep(200);
  const dark = await win.evaluate(() => [document.documentElement.dataset.theme, getComputedStyle(document.querySelector('.shell')).backgroundColor, getComputedStyle(document.querySelector('.shell-top')).backgroundColor]);
  await win.click('.shell-theme'); await sleep(200);
  ok('Planejador continua escuro mesmo no tema claro (moldura e barra)', dark[0] === 'light' && dark[1] === 'rgb(10, 10, 10)' && dark[2] === 'rgb(10, 10, 10)', dark.join(' '));
  await openArea(win, 'Escrita').catch(async () => { await win.click('.shell-nav-item[data-nav="escrita"]'); await win.waitForSelector('h2:has-text("Meus livros")'); });
  await win.click('text=Novo livro >> nth=0'); await win.fill('.modal input', 'Teclado'); await win.click('.modal >> text=Criar livro');
  await win.waitForSelector('.page-content');
  const panel = () => win.locator('.right-panel').count();
  const before = await panel();
  await win.keyboard.press('Control+.'); await sleep(200); const mid = await panel();
  await win.keyboard.press('Control+.'); await sleep(200); const after = await panel();
  ok('Escritor: Ctrl+. recolhe e reabre o painel na mesma aba', before === 1 && mid === 0 && after === 1 && (await win.locator('.panel-head h3').textContent()) === 'Inserir', `${before}${mid}${after}`);

  // tema claro na shell
  await win.click('.shell-theme'); await sleep(250);
  const top = await win.evaluate(() => [getComputedStyle(document.querySelector('.shell-top')).backgroundColor, getComputedStyle(document.querySelector('.shell-name')).color]);
  ok('tema claro: shell em cinza bem claro com texto escuro (ADR-019)', top[0] === 'rgb(243, 243, 241)' && top[1] === 'rgb(18, 18, 19)', top.join(' '));
  ok('interface em Inter, embutida', await win.evaluate(() => getComputedStyle(document.body).fontFamily.startsWith('"Inter Variable"') && document.fonts.check('13px "Inter Variable"')));
  await shot(win, 'kb01-escritor-claro');
  await win.click('.shell-nav-item[data-nav="inicio"]'); await win.waitForSelector('.hub-node'); await sleep(400);
  await shot(win, 'kb02-inicio-claro');
  await win.click('.shell-theme'); await sleep(200);
  ok('tema escuro de volta', (await win.evaluate(() => getComputedStyle(document.querySelector('.shell-top')).backgroundColor)) === 'rgb(10, 10, 11)');

  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));
  res.forEach((x) => console.log(x)); console.log('LOGS', JSON.stringify(logs));
  await app.close();
})().catch((e) => { res.forEach((x) => console.log(x)); console.error(e); process.exit(1); });
