// 1.0-e (ADR-004): na primeira abertura da 1.0, cópia completa da pasta de dados ao lado dela, conferida, uma vez só;
// instalação nova não copia nada.
const { launch, shot, openArea, S } = require('./lib.cjs');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
const copies = (root) => fs.readdirSync(root).filter((n) => n.startsWith('COGITO-copia-antes-da-1.0-'));
(async () => {
  // pasta de quem já usava a 0.17: um livro com imagem e um PDF na biblioteca
  const root = path.join(S, 'datacp'); const docs = path.join(root, 'docs');
  fs.rmSync(root, { recursive: true, force: true });
  const put = (rel, s) => { const f = path.join(docs, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
  const book = { version: 1, id: 'livro-0a0b0c0d0e0f', title: 'Diário Antigo', author: '', format: 'A4', createdAt: 1, updatedAt: 2, chapters: [{ id: 'c1', title: 'Capítulo 1', pages: [{ id: 'p1', content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Texto antigo.' }] }] } }], sections: [] }], toc: { custom: [], overrides: {} } };
  put('Livros/livro-0a0b0c0d0e0f/livro.json', JSON.stringify(book));
  put('Livros/livro-0a0b0c0d0e0f/imagens/foto.png', 'x'.repeat(4000));
  put('Biblioteca/regras.pdf', 'p'.repeat(9000));

  let { app, win, logs } = await launch('datacp');
  await win.waitForSelector('.hub-node');
  const toastOk = await win.waitForSelector('.toast:has-text("Cópia de segurança antes da 1.0")', { timeout: 15000 }).then(() => true, () => false);
  ok('aviso da cópia aparece, com o caminho', toastOk && (await win.locator('.toast').first().textContent()).includes('COGITO-copia-antes-da-1.0-'));
  ok('aviso oferece mostrar na pasta', (await win.locator('.toast button:has-text("Mostrar na pasta")').count()) === 1);
  await shot(win, 'cp01-aviso');
  const made = copies(root);
  ok('uma cópia ao lado da pasta de dados', made.length === 1, made.join(' '));
  const dest = path.join(root, made[0] || 'x');
  ok('cópia idêntica: livro, imagem e PDF', fs.readFileSync(path.join(dest, 'Livros/livro-0a0b0c0d0e0f/livro.json'), 'utf8') === JSON.stringify(book)
    && fs.readFileSync(path.join(dest, 'Livros/livro-0a0b0c0d0e0f/imagens/foto.png'), 'utf8').length === 4000 && fs.statSync(path.join(dest, 'Biblioteca/regras.pdf')).size === 9000);
  const marker = JSON.parse(fs.readFileSync(path.join(docs, '.cogito', 'copia-1.0.json'), 'utf8'));
  ok('ficha da cópia anotada', marker.state === 'feita' && marker.files >= 3 && marker.dest === dest);
  await openArea(win, 'Escrita');
  ok('o livro original continua no lugar', (await win.locator('.book-card .book-info strong').allTextContents()).join('|') === 'Diário Antigo');
  await app.close();

  // reabrir: não copia de novo
  ({ app, win, logs } = await launch('datacp'));
  await win.waitForSelector('.hub-node'); await sleep(2500);
  ok('reabrir não copia de novo nem avisa', copies(root).length === 1 && (await win.locator('.toast:has-text("Cópia de segurança")').count()) === 0);
  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));
  await app.close();

  // instalação nova: nada a copiar
  fs.rmSync(path.join(S, 'datacp2'), { recursive: true, force: true });
  ({ app, win, logs } = await launch('datacp2'));
  await win.waitForSelector('.hub-node'); await sleep(1500);
  const m2 = JSON.parse(fs.readFileSync(path.join(S, 'datacp2', 'docs', '.cogito', 'copia-1.0.json'), 'utf8'));
  ok('instalação nova: sem cópia, só anota', m2.state === 'nada' && copies(path.join(S, 'datacp2')).length === 0);
  res.forEach((x) => console.log(x)); console.log('LOGS', JSON.stringify(logs));
  await app.close();
})().catch((e) => { res.forEach((x) => console.log(x)); console.error(e); process.exit(1); });
