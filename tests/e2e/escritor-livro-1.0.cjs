// 1.1-a (ADR-006): livro gravado pela 1.0 (TipTap 2) abre igual no TipTap 3 e, depois de editado e gravado, o
// conteúdo de cada página volta ao disco idêntico — nada some nem muda de formato.
// O livro de exemplo (fixtures/livro-1.0) foi gravado pela própria 1.0: títulos, negrito e itálico, tabelas com
// fórmula, bloco de RPG, imagens com contorno, formas; mais uma página com sublinhado, tachado, código, quebra de
// linha, listas, citação, linha horizontal e alinhamentos.
const { launch, shot, openArea, S } = require('./lib.cjs');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
const ID = 'livro-f1x7ure10a0b';
(async () => {
  const root = path.join(S, 'datacompat'); const docs = path.join(root, 'docs');
  fs.rmSync(root, { recursive: true, force: true });
  fs.cpSync(path.join(S, 'fixtures/livro-1.0', ID), path.join(docs, 'Livros', ID), { recursive: true });
  const file = path.join(docs, 'Livros', ID, 'livro.json');
  const before = JSON.parse(fs.readFileSync(file, 'utf8'));
  const pagesOf = (b) => b.chapters.flatMap((c) => [...c.pages, ...c.sections.flatMap((s) => s.pages)]);

  const { app, win, logs } = await launch('datacompat');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1600, 1000));
  await win.waitForSelector('.hub-node');
  await openArea(win, 'Escrita');
  await win.click('.book-card:has-text("Livro da 1.0") .book-open, .book-card:has-text("Livro da 1.0")');
  await win.waitForSelector('.page-content');

  // Passa por todas as páginas (a Escrita mostra uma por vez): em cada uma, escreve e apaga uma letra no fim, e o
  // editor regrava a página. Conta o que aparece em cada uma.
  let touched = 0; const seen = { image: 0, shape: 0, table: 0, rpg: 0, marks: 0 }; // marks: o máximo numa página só
  const rows = await win.locator('.page-row').count();
  for (let i = 0; i < rows; i++) {
    await win.locator('.page-row').nth(i).click(); await sleep(450);
    const n = await win.evaluate(() => ({
      image: [...document.querySelectorAll('.page-content img')].filter((im) => im.complete && im.naturalWidth > 0).length,
      shape: document.querySelectorAll('.page-content .shape-node').length,
      table: document.querySelectorAll('.page-content table').length,
      rpg: document.querySelectorAll('.page-content .rpg-block').length,
      marks: ['u', 's', 'code', 'ul', 'ol', 'blockquote', 'hr', 'br'].filter((t) => document.querySelector(`.page-content ${t}`)).length,
    }));
    for (const k of Object.keys(seen)) seen[k] = k === 'marks' ? Math.max(seen[k], n[k]) : seen[k] + n[k];
    await win.locator('.page-content').first().evaluate((el) => el.focus());
    await win.keyboard.press('Control+End'); await win.keyboard.type('x'); await win.keyboard.press('Backspace');
    touched++;
    if (n.shape || n.marks) await shot(win, `lc-pagina-${i + 1}`);
  }
  ok('todas as páginas abertas e editadas', touched === pagesOf(before).length, `${touched}/${pagesOf(before).length}`);
  ok('imagens, formas, tabelas e bloco de RPG aparecem', seen.image === 2 && seen.shape === 2 && seen.table === 3 && seen.rpg === 1, JSON.stringify(seen));
  ok('marcas, listas, citação e linha aparecem', seen.marks === 8, `${seen.marks}/8`);

  await win.keyboard.press('Control+s'); await sleep(1500);
  const after = JSON.parse(fs.readFileSync(file, 'utf8'));
  const a = pagesOf(after); const b = pagesOf(before);
  // Atributos vazios (null) são o valor padrão: o editor os escreve por extenso, e já era assim na 1.0.
  const norm = (n) => JSON.stringify(n, (k, v) => (k === 'attrs' && v && typeof v === 'object'
    ? (Object.keys(v).some((x) => v[x] !== null) ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null)) : undefined) : v));
  const byId = new Map(a.map((p) => [p.id, p]));
  const diff = b.map((p) => (norm(p.content) === norm(byId.get(p.id)?.content) ? null : p.id)).filter(Boolean);
  ok('o livro foi regravado', after.updatedAt > before.updatedAt);
  ok('conteúdo de cada página idêntico ao da 1.0', diff.length === 0, diff.join(' '));
  if (diff.length) {
    const sa = norm(byId.get(diff[0])?.content) || ''; const sb = norm(b.find((p) => p.id === diff[0]).content);
    let k = 0; while (k < sa.length && sa[k] === sb[k]) k++;
    console.log('1.0:', sb.slice(Math.max(0, k - 120), k + 120)); console.log('1.1:', sa.slice(Math.max(0, k - 120), k + 120));
  }
  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));
  await app.close();
  console.log(res.join('\n'));
  process.exit(res.some((r) => r.startsWith('FAIL')) ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
