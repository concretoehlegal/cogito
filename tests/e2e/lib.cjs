/*
 * Ajudante dos testes de interface: abre o COGITO (o build em dist/) com o Electron do projeto, numa pasta de dados
 * descartável. Cada roteiro imprime linhas "PASS ..." ou "FAIL ..." e o executor (run.cjs) junta o resultado.
 *
 * Pasta de trabalho (dados, PDFs exportados, capturas): COGITO_E2E_DIR ou <temp>/cogito-e2e.
 * Os arquivos de exemplo (fixtures/) são copiados para lá, porque os roteiros os leem por S/fixtures.
 */
const { _electron } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const APP = path.resolve(__dirname, '..', '..');
const S = process.env.COGITO_E2E_DIR || path.join(os.tmpdir(), 'cogito-e2e');
fs.mkdirSync(S, { recursive: true });
fs.cpSync(path.join(__dirname, 'fixtures'), path.join(S, 'fixtures'), { recursive: true });

/** Caminho do executável do Electron instalado no projeto (require('electron') devolve o caminho fora do Electron). */
const ELECTRON = require('electron');

async function launch(dataName = 'data', opts = {}) {
  const data = path.join(S, dataName);
  const app = await _electron.launch({
    executablePath: ELECTRON,
    args: [APP, ...(process.platform === 'linux' ? ['--no-sandbox'] : []), '--disable-gpu', ...(opts.args || [])],
    env: { ...process.env, COGITO_DATA_DIR: path.join(data, 'docs'), COGITO_USER_DATA: path.join(data, 'user') },
  });
  const win = await app.firstWindow();
  const logs = [];
  win.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
  win.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  await win.waitForLoadState('domcontentloaded');
  if (opts.size) await app.evaluate(({ BrowserWindow }, s) => BrowserWindow.getAllWindows()[0].setSize(s[0], s[1]), opts.size);
  return { app, win, logs, data };
}
const shot = (win, name) => win.screenshot({ path: path.join(S, name + '.png') });
/**
 * O app sempre abre na tela Início (constelação, ADR-017). Abre uma área pela navegação lateral:
 * 'Escrita' (lista de livros) ou 'RPG' (lista de campanhas).
 */
async function openArea(win, area) {
  if (area === 'RPG') await enableRpg(win);
  await win.waitForSelector('.hub-nav');
  await win.click(`.hub-nav:has-text("${area}")`);
  await win.waitForSelector(area === 'RPG' ? '.pd-head' : '.home-head');
}
/**
 * Liga a extensão RPG (ADR-016) pelas preferências, se ainda não estiver ligada. Numa pasta de dados nova o app a deixa
 * desligada (não há campanhas); espera essa decisão antes de gravar, para não ser sobrescrita, e recarrega.
 */
async function enableRpg(win) {
  await win.waitForFunction(() => JSON.parse(localStorage.getItem('cogito.prefs') || '{}').rpg !== undefined);
  if (await win.evaluate(() => JSON.parse(localStorage.getItem('cogito.prefs') || '{}').rpg === true)) return;
  await win.evaluate(() => { const p = JSON.parse(localStorage.getItem('cogito.prefs') || '{}'); localStorage.setItem('cogito.prefs', JSON.stringify({ ...p, rpg: true })); });
  await win.reload(); await win.waitForSelector('.shell-top');
}
module.exports = { launch, shot, openArea, enableRpg, S, APP };
