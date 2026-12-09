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

/** Pasta de dados de cada janela aberta (para ler as configurações gravadas). */
const dataOf = new WeakMap();

async function launch(dataName = 'data', opts = {}) {
  const data = path.join(S, dataName);
  const app = await _electron.launch({
    executablePath: ELECTRON,
    args: [APP, ...(process.platform === 'linux' ? ['--no-sandbox'] : []), '--disable-gpu', ...(opts.args || [])],
    env: { ...process.env, COGITO_DATA_DIR: path.join(data, 'docs'), COGITO_USER_DATA: path.join(data, 'user') },
  });
  const win = await app.firstWindow();
  dataOf.set(win, path.join(data, 'docs'));
  const logs = [];
  win.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
  win.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  await win.waitForLoadState('domcontentloaded');
  if (opts.size) await app.evaluate(({ BrowserWindow }, s) => BrowserWindow.getAllWindows()[0].setSize(s[0], s[1]), opts.size);
  return { app, win, logs, data };
}
const shot = (win, name) => win.screenshot({ path: path.join(S, name + '.png') });
/**
 * O app sempre abre na tela Início (constelação, ADR-017). Abre uma área pelo balão do alto (ADR-020):
 * 'Escrita' (lista de livros) ou 'RPG' (lista de campanhas).
 */
async function openArea(win, area) {
  if (area === 'RPG') await enableRpg(win);
  await win.click(`.shell-nav-item[data-nav="${area === 'RPG' ? 'rpg' : 'escrita'}"]`);
  await win.waitForSelector(area === 'RPG' ? '.pd-head' : '.home-head');
}
/** Abre Arquivos pelo balão e a seção pedida ('Recentes', 'Favoritos' ou 'Lixeira') pelo seletor em balão. */
async function openArquivos(win, section) {
  // outras áreas também têm seletor em balão (Memórias / Quadros): confere se é o de Arquivos
  if (!(await win.locator('.hub-seg button:has-text("Lixeira")').count())) { await win.click('.shell-nav-item[data-nav="arquivos"]'); await win.waitForSelector('.hub-seg button:has-text("Lixeira")'); }
  await win.click(`.hub-seg button:has-text("${section}")`);
  await win.waitForSelector(section === 'Lixeira' ? '.arq-lixeira' : `.arq-${section.toLowerCase()}`);
}
/**
 * Liga a extensão RPG (ADR-016) pelas preferências, se ainda não estiver ligada. Numa pasta de dados nova o app a deixa
 * desligada (não há campanhas); espera essa decisão antes de gravar, para não ser sobrescrita, e recarrega.
 */
async function enableRpg(win) {
  await waitPref(win, 'rpg');
  if (prefs(win).rpg === true) return;
  await setPrefs(win, { rpg: true });
}

/* Preferências (1.0-f): ficam em <dados>/.cogito/configuracoes.json, gravadas pelo app logo depois de mudarem. */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** O arquivo de configurações como está no disco (ou null). */
function settingsFile(win) {
  try { return JSON.parse(fs.readFileSync(path.join(dataOf.get(win), '.cogito', 'configuracoes.json'), 'utf8')); } catch { return null; }
}
/** As preferências gravadas no disco. */
const prefs = (win) => (settingsFile(win)?.values?.prefs) || {};
/** Espera a preferência `key` aparecer no disco (até 10 s). */
async function waitPref(win, key) {
  for (let i = 0; i < 100 && prefs(win)[key] === undefined; i++) await sleep(100);
  if (prefs(win)[key] === undefined) throw new Error(`preferência ${key} não foi gravada`);
}
/** Muda preferências pelo app (como as Configurações fariam no próximo carregamento) e recarrega a página. */
async function setPrefs(win, patch) {
  await sleep(400); // deixa o app terminar de gravar o que estava esperando
  const next = { ...prefs(win), ...patch };
  for (const k of Object.keys(patch)) if (patch[k] === undefined) delete next[k];
  await win.evaluate((p) => window.cogito.settingsSet({ prefs: p }), next);
  await win.reload(); await win.waitForSelector('.shell-top');
}
module.exports = { launch, shot, openArea, openArquivos, enableRpg, prefs, waitPref, setPrefs, settingsFile, S, APP };
