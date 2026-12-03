// 1.0-f: configurações em <dados>/.cogito/configuracoes.json. Quem vem da 0.17 tem as preferências no localStorage:
// na primeira abertura elas vão para o arquivo (uma vez só, sem apagar o localStorage); depois, o arquivo manda.
const { launch, shot, settingsFile, S } = require('./lib.cjs');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const ok = (n, c, x = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`);
const waitFile = async (win, test) => { for (let i = 0; i < 50; i++) { const f = settingsFile(win); if (f && test(f)) return f; await sleep(100); } return settingsFile(win); };
(async () => {
  const root = path.join(S, 'datacfg'); const cfg = path.join(root, 'docs', '.cogito', 'configuracoes.json');
  fs.rmSync(root, { recursive: true, force: true });

  // 1) Simula a 0.17: preferências só no localStorage, sem arquivo de configurações.
  let { app, win, logs } = await launch('datacfg');
  await win.waitForSelector('.hub-node');
  ok('instalação nova: o arquivo é criado', !!(await waitFile(win, (f) => f.values?.prefs?.rpg !== undefined)));
  await win.evaluate(() => {
    localStorage.setItem('cogito.theme', JSON.stringify('light'));
    localStorage.setItem('cogito.prefs', JSON.stringify({ sound: false, volume: 0.3, uiScale: 1, leftWidth: 300, xmas: 'off' }));
    localStorage.setItem('cogito.viewMode', JSON.stringify('spread'));
    localStorage.setItem('cogito.rightTab', 'null');
    localStorage.setItem('cogito.planTextLinks', '0');
    localStorage.setItem('cogito.dados', JSON.stringify([{ t: 'histórico de rolagens' }]));
  });
  await sleep(400); await app.close();
  fs.rmSync(cfg, { force: true }); fs.rmSync(cfg + '.bak', { force: true });

  // 2) Primeira abertura da 1.0: migra.
  ({ app, win, logs } = await launch('datacfg'));
  await win.waitForSelector('.hub-node');
  const f = await waitFile(win, (x) => !!x.migrated);
  const v = f?.values || {};
  ok('migra do localStorage, uma vez', f?.migrated?.from === 'localStorage', JSON.stringify(f?.migrated));
  ok('preferências migradas', v.theme === 'light' && v.viewMode === 'spread' && v.prefs?.sound === false && v.prefs?.volume === 0.3 && v.prefs?.leftWidth === 300 && v.planTextLinks === false && v.rightTab === false, JSON.stringify(v));
  ok('histórico de rolagens não migra (estado de uso)', !('dados' in v) && !JSON.stringify(v).includes('histórico'));
  ok('abre com o tema migrado', (await win.evaluate(() => document.documentElement.dataset.theme)) === 'light');
  ok('o localStorage não é apagado', (await win.evaluate(() => localStorage.getItem('cogito.theme'))) === '"light"');
  await shot(win, 'cf01-migrado');

  // 3) Mudar pela interface grava no arquivo (e não no localStorage).
  await win.click('.shell-theme');
  const g = await waitFile(win, (x) => x.values?.theme === 'dark');
  ok('trocar o tema grava no arquivo', g?.values?.theme === 'dark');
  ok('a versão anterior fica no .bak', JSON.parse(fs.readFileSync(cfg + '.bak', 'utf8')).values.theme === 'light');
  ok('o localStorage fica como estava', (await win.evaluate(() => localStorage.getItem('cogito.theme'))) === '"light"');
  const at = g?.migrated?.at;
  await app.close();

  // 4) Reabrir: o arquivo manda; não migra de novo.
  ({ app, win, logs } = await launch('datacfg'));
  await win.waitForSelector('.hub-node'); await sleep(600);
  ok('reabrir: tema do arquivo', (await win.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
  ok('reabrir: não migra de novo', settingsFile(win)?.migrated?.at === at && settingsFile(win)?.values?.theme === 'dark');

  // 5) Conta e plano (ADR-012): o estado real, sem botões.
  await win.click('.shell-nav-item[data-nav="configuracoes"]'); await win.waitForSelector('.set-account');
  const acc = await win.locator('.set-account').textContent();
  ok('Configurações mostram a conta local e o plano Free', acc.includes('Uso local, sem conta.') && acc.includes('Plano Free') && acc.includes('versão 1.4'), acc);
  ok('nenhum botão de conta ou login', (await win.locator('.set-account button, .set-account a, .set-account input').count()) === 0);
  await shot(win, 'cf02-conta');
  await win.click('.modal >> text=Concluir');

  ok('sem erros no console', !logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')), logs.join(' | '));
  res.forEach((x) => console.log(x)); console.log('LOGS', JSON.stringify(logs));
  await app.close();
})().catch((e) => { console.error('ERRO', e); process.exit(1); });
