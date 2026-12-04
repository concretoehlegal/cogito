// 1.1-b: o quadro do Planejador roda no motor de quadro do Core (src/core/board) e se comporta como antes.
// Cobre o que os outros roteiros do Planejador não cobrem: zoom com Ctrl + rolagem fora do desfazer, Enquadrar tudo,
// moldura levando o que está dentro (e desfazer), alça de tamanho, "Escrever no quadro", texto vazio que some,
// dois cliques no fundo (nota nova) e numa ficha (edita o título).
const { launch, shot, openArea, S } = require('./lib.cjs');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
const fail = setTimeout(() => { console.log(res.join('\n')); console.error('tempo esgotado'); process.exit(1); }, 120000);
(async () => {
  fs.rmSync(S + '/dataqm', { recursive: true, force: true });
  const { app, win, logs } = await launch('dataqm');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1600, 960));
  await win.waitForSelector('.home h1');
  const id = await win.evaluate(async () => {
    const c = window.cogito; const m = await c.planCreate({ name: 'Motor', icon: 'mapa' });
    const p = await c.planLoad(m.id);
    const nd = (id, type, title, x, y, w, h, extra = {}) => ({ id, type, x, y, w, h, title, subtitle: '', color: '#8a8a8a', icon: 'mapa', image: null, body: '', tags: [], ...extra });
    p.nodes = [
      nd('f', 'moldura', 'Ato 1', 0, 0, 600, 400), nd('n1', 'nota', 'Dentro', 40, 60, 200, 140),
      nd('out', 'local', 'Fora', 700, 0, 260, 180), nd('cx', 'caixa', '', 40, 480, 280, 140, { body: 'Caixa' }),
    ];
    p.view = { x: 200, y: 100, zoom: 1 };
    await c.planSave(p); return m.id;
  });
  const file = path.join(S, 'dataqm/docs/Planejador', id, 'plano.json');
  const plan = () => JSON.parse(fs.readFileSync(file, 'utf8'));
  const node = (nid) => plan().nodes.find((n) => n.id === nid);
  const settle = async () => { await win.evaluate(() => window.__flushPlan?.()); await sleep(1100); };
  const box = async (sel) => win.locator(sel).boundingBox();
  await openArea(win, 'RPG'); await win.waitForSelector('.pd-row');
  await win.click('.pd-detail button:has-text("Abrir quadro")'); await win.waitForSelector('.plan-screen'); await sleep(600);
  const canvasBox = await box('.plan-canvas');
  const empty = { x: canvasBox.x + canvasBox.width - 60, y: canvasBox.y + canvasBox.height - 60 }; // canto vazio do quadro

  // Zoom com Ctrl + rolagem: vai para o arquivo, mas não entra no desfazer.
  await win.mouse.move(empty.x, empty.y);
  await win.keyboard.down('Control'); await win.mouse.wheel(0, -200); await win.keyboard.up('Control'); await sleep(2300); await settle();
  const z1 = plan().view.zoom;
  ok('Ctrl + rolagem aproxima e a visão é gravada', z1 > 1.2, String(z1));
  await win.keyboard.press('Control+z'); await sleep(300); await settle();
  ok('desfazer não mexe no zoom nem nas fichas', plan().view.zoom === z1 && plan().nodes.length === 4, `${plan().view.zoom}`);
  await win.click('button[title="Enquadrar tudo"]'); await sleep(2300); await settle();
  const v = plan().view;
  ok('Enquadrar tudo muda a visão', v.zoom !== z1, JSON.stringify(v));

  // Moldura arrastada pelo rótulo leva a nota de dentro; a ficha de fora fica. Desfazer volta tudo.
  const lab = await box('.pn-node[data-id="f"] .pn-frame-label');
  const zoom = v.zoom;
  await win.mouse.move(lab.x + 10, lab.y + 6); await win.mouse.down();
  await win.mouse.move(lab.x + 10 + 100 * zoom, lab.y + 6 + 50 * zoom, { steps: 8 }); await win.mouse.up(); await settle();
  const f1 = node('f'); const n1 = node('n1'); const o1 = node('out');
  ok('moldura leva o que está dentro', f1.x === 100 && f1.y === 50 && n1.x === 140 && n1.y === 110, JSON.stringify({ f: [f1.x, f1.y], n1: [n1.x, n1.y] }));
  ok('o que está fora fica', o1.x === 700 && o1.y === 0);
  await win.mouse.click(empty.x, empty.y); await win.keyboard.press('Control+z'); await settle();
  ok('desfazer devolve moldura e conteúdo', node('f').x === 0 && node('n1').x === 40);

  // Alça de tamanho (nota selecionada sozinha).
  const nb = await box('.pn-node[data-id="n1"]');
  await win.mouse.click(nb.x + 20, nb.y + 40); await sleep(200);
  const h = await box('.pn-node[data-id="n1"] .pn-handle.size');
  await win.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await win.mouse.down();
  await win.mouse.move(h.x + h.width / 2 + 60 * zoom, h.y + h.height / 2 + 40 * zoom, { steps: 6 }); await win.mouse.up(); await settle();
  ok('alça muda largura e altura', node('n1').w === 260 && node('n1').h === 180, `${node('n1').w}×${node('n1').h}`);

  // "Escrever no quadro" no painel da caixa de texto.
  const cb = await box('.pn-node[data-id="cx"]');
  await win.mouse.click(cb.x + 20, cb.y + 20); await sleep(200);
  await win.click('.plan-panel button:has-text("Escrever no quadro")'); await sleep(300);
  const focused = await win.evaluate(() => document.activeElement?.matches('textarea.pn-inline') ?? false);
  await win.keyboard.type(' extra'); await win.keyboard.press('Escape'); await settle();
  ok('"Escrever no quadro" abre a escrita na caixa', focused && node('cx').body === 'Caixa extra', JSON.stringify({ focused, body: node('cx').body }));

  // Texto vazio some ao sair.
  await win.mouse.click(empty.x, empty.y); await win.keyboard.press('t'); await sleep(100);
  await win.mouse.click(empty.x - 200, empty.y - 80); await sleep(250); await win.keyboard.press('Escape'); await settle();
  ok('texto vazio some ao sair', !plan().nodes.some((n) => n.type === 'texto') && await win.locator('.plan-tool.on:has-text("Mover")').count() === 1, plan().nodes.map((n) => n.type).join(','));

  // Dois cliques no fundo: nota nova. Dois cliques numa ficha de texto: edita o título no painel.
  await win.mouse.dblclick(empty.x - 120, empty.y - 120); await settle();
  ok('dois cliques no fundo criam uma nota', plan().nodes.filter((n) => n.type === 'nota').length === 2);
  const ob = await box('.pn-node[data-id="out"]');
  await win.mouse.dblclick(ob.x + ob.width / 2, ob.y + ob.height / 2); await sleep(300);
  const title = await win.evaluate(() => { const a = document.activeElement; return a && a.closest('.plan-panel') ? a.value : null; });
  ok('dois cliques numa ficha editam o título', title === 'Fora', String(title));
  await shot(win, 'quadro-motor');

  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));
  await app.close(); clearTimeout(fail);
  console.log(res.join('\n'));
  process.exit(res.some((r) => r.startsWith('FAIL')) ? 1 : 0);
})().catch((e) => { console.error(e); console.log(res.join('\n')); process.exit(1); });
