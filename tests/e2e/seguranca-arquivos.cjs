// 1.1-a: arquivos do usuário (imagens, anexos…) vêm da mesma origem do app, mas nunca rodam como página: um SVG com
// script não executa nem quando alguém tenta abri-lo como página ou dentro de um quadro. Anexos executáveis e scripts
// só abrem no programa padrão depois de confirmar.
const { launch, openArea, S } = require('./lib.cjs');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
const ID = 'livro-5e6a7a8b9c0d';
setTimeout(() => { console.log(res.concat('FAIL  roteiro passou do tempo').join('\n')); process.exit(1); }, 90000);
(async () => {
  const root = path.join(S, 'datasec'); const docs = path.join(root, 'docs');
  fs.rmSync(root, { recursive: true, force: true });
  const dir = path.join(docs, 'Livros', ID);
  fs.mkdirSync(path.join(dir, 'imagens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'anexos'), { recursive: true });
  const evil = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#5f6b28"/>'
    + '<script>try { top.__pwned = 1 } catch (e) {} try { parent.__pwned = 1 } catch (e) {}</script></svg>';
  fs.writeFileSync(path.join(dir, 'imagens', 'mau.svg'), evil);
  fs.writeFileSync(path.join(dir, 'anexos', 'pagina.html'), '<script>top.__pwned = 2</script>');
  fs.writeFileSync(path.join(dir, 'anexos', 'instalar.exe'), 'MZ');
  fs.writeFileSync(path.join(dir, 'anexos', 'notas.txt'), 'texto');
  const page = { id: 'p1', content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Com SVG.' }] },
    { type: 'image', attrs: { src: `cogito://app/__img/${ID}/mau.svg`, alt: 'mau.svg', title: null, width: '20%', align: 'center', wrap: 'none', x: 0, y: 0 } }] } };
  fs.writeFileSync(path.join(dir, 'livro.json'), JSON.stringify({ version: 1, id: ID, title: 'Livro com SVG', author: '', format: 'A4', pageStyle: 'cinza', showPageNumbers: true,
    createdAt: 1, updatedAt: 2, chapters: [{ id: 'c1', title: 'Capítulo 1', pages: [page], sections: [] }], toc: { title: 'Sumário', includeInExport: true, overrides: {}, custom: [] } }));

  const { app, win, logs } = await launch('datasec');
  await win.waitForSelector('.hub-node');
  const img = `cogito://app/__img/${ID}/mau.svg`; const ref = `cogito://app/__ref/${ID}/pagina.html`;

  const h = await win.evaluate(async (u) => { const r = await fetch(u); return { csp: r.headers.get('content-security-policy') || '', nosniff: r.headers.get('x-content-type-options') || '' }; }, img);
  ok('arquivo do usuário vem isolado e sem scripts', h.csp.includes('sandbox') && h.csp.includes("default-src 'none'") && h.nosniff === 'nosniff', JSON.stringify(h));
  const h404 = await win.evaluate(async (u) => (await fetch(u)).headers.get('content-security-policy') || '', `cogito://app/__img/${ID}/nao-existe.svg`);
  ok('mesmo o "não encontrado" vem isolado', h404.includes('sandbox'));

  // a imagem continua aparecendo no livro
  await openArea(win, 'Escrita');
  await win.click('.book-card:has-text("Livro com SVG")'); await win.waitForSelector('.page-content img');
  await sleep(500);
  ok('SVG aparece como imagem no livro', await win.locator('.page-content img').evaluate((i) => i.complete && i.naturalWidth === 40));

  // anexos: o executável pergunta antes (e não abre se a resposta for não); o texto abre direto
  await app.evaluate(({ dialog, shell }) => {
    global.__asked = []; global.__opened = []; global.__answer = 0;
    dialog.showMessageBox = async (_w, o) => { global.__asked.push(o.message); return { response: global.__answer }; };
    shell.openPath = async (p) => { global.__opened.push(p); return ''; };
  });
  const state = () => app.evaluate(() => ({ asked: global.__asked, opened: global.__opened.map((p) => p.split(/[\\/]/).pop()) }));
  await win.click('.rail-btn[aria-label="Anexos"]'); await win.waitForSelector('.file-list li');
  await win.click('.file-main:has-text("instalar.exe")'); await sleep(400);
  let st = await state();
  ok('executável pergunta antes e não abre com "Não abrir"', st.asked.length === 1 && st.asked[0].includes('instalar.exe') && st.opened.length === 0, JSON.stringify(st));
  await app.evaluate(() => { global.__answer = 1; });
  await win.click('.file-main:has-text("instalar.exe")'); await sleep(400);
  st = await state();
  ok('com "Abrir mesmo assim" abre no programa padrão', st.asked.length === 2 && st.opened.join() === 'instalar.exe', JSON.stringify(st));
  await win.click('.file-main:has-text("notas.txt")'); await sleep(400);
  st = await state();
  ok('texto abre direto, sem perguntar', st.asked.length === 2 && st.opened.join() === 'instalar.exe,notas.txt', JSON.stringify(st));


  // tentar abrir como página: a janela não sai do app e nada roda
  // (a URL é lida pelo Playwright, sem rodar nada na página: se a janela saiu do app, o roteiro termina aqui)
  let left = '';
  for (const u of [img, ref]) { await win.evaluate((x) => { location.href = x; }, u).catch(() => {}); await sleep(600); if (new URL(win.url()).pathname.startsWith('/__')) { left = win.url(); break; } }
  ok('a janela não navega para arquivos do usuário', !left, left || win.url());
  if (left) { await app.close().catch(() => {}); console.log(res.join('\n')); process.exit(1); }
  ok('o app continua na tela', await win.locator('.shell').count() === 1);

  // tentar abrir dentro de um quadro: bloqueado, e o script do SVG não roda
  await win.evaluate((x) => { for (const u of x) { const f = document.createElement('iframe'); f.src = u; document.body.append(f); } }, [img, ref]);
  await sleep(1000);
  ok('o script dentro do SVG ou do anexo não roda', (await win.evaluate(() => window.__pwned)) === undefined);
  await win.evaluate(() => document.querySelectorAll('body > iframe').forEach((f) => f.remove()));

  ok('sem erros de página', !logs.some((l) => l.startsWith('[pageerror]')), logs.join(' | '));
  await app.close();
  console.log(res.join('\n'));
  process.exit(res.some((r) => r.startsWith('FAIL')) ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
