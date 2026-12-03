'use strict';
/*
 * COGITO — configurações do app em arquivo (etapa 1.0-f; decisão de 2026-12-03).
 *
 * Arquivo: <dados>/.cogito/configuracoes.json (vai junto com a pasta do usuário), gravação atômica com .bak.
 *   { version: 1, values: { <chave>: <valor JSON> }, migrated?: { from: 'localStorage', at } }
 * As chaves são as preferências da interface (prefs, theme, viewMode…); o processo principal não interpreta os valores,
 * só guarda (a interface normaliza ao ler). Chaves desconhecidas são mantidas, para uma versão mais antiga do app não
 * apagar o que uma mais nova gravou.
 * Na primeira abertura da 1.0 o arquivo não existe: a interface manda o que estava no localStorage (`migrate`), uma
 * vez só. O localStorage não é apagado (volta atrás: a 0.17 continua lendo o que tinha).
 * A interface lê o arquivo de forma síncrona ao abrir (antes de desenhar a tela), por `settings:loadSync`.
 */
const path = require('node:path');
const fs = require('node:fs');
const { writeJsonAtomic } = require('./workspace.cjs');

const KEY_RE = /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;
const MAX_BYTES = 1024 * 1024;

/** Tolerante: só objetos; chaves com nome válido; valores como vieram (já são JSON). */
function normalizeValues(o) {
  const out = {};
  if (o && typeof o === 'object' && !Array.isArray(o)) {
    for (const [k, v] of Object.entries(o)) if (KEY_RE.test(k) && v !== undefined && v !== null) out[k] = v;
  }
  return out;
}

function createSettings(env) {
  const FILE = path.join(env.dataDir, '.cogito', 'configuracoes.json');
  const now = env.now || (() => Date.now());
  let cache = null; // { exists, values, migrated? }
  let queue = Promise.resolve();
  const serial = (job) => { const next = queue.then(job, job); queue = next.catch(() => {}); return next; };

  const readSync = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

  function loadSync() {
    if (cache) return cache;
    let raw = null;
    try { raw = readSync(FILE); } catch (e) {
      if (e.code !== 'ENOENT') { try { fs.copyFileSync(FILE, FILE.replace(/\.json$/, `.corrompido-${now()}.json`)); } catch { /* sem cópia */ } }
      try { raw = readSync(`${FILE}.bak`); } catch { raw = null; }
    }
    if (!raw || typeof raw !== 'object') cache = { exists: false, values: {} };
    else cache = { exists: true, values: normalizeValues(raw.values), ...(raw.migrated ? { migrated: raw.migrated } : {}) };
    return cache;
  }

  function write() {
    const snap = { version: 1, values: cache.values, ...(cache.migrated ? { migrated: cache.migrated } : {}) };
    return serial(() => writeJsonAtomic(FILE, snap, true));
  }

  /** Muda algumas chaves (`null` apaga). Recusa se o arquivo passaria de 1 MB. */
  async function set(patch) {
    const cur = loadSync();
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('Configuração inválida.');
    const values = { ...cur.values };
    for (const [k, v] of Object.entries(patch)) {
      if (!KEY_RE.test(k)) throw new Error('Configuração inválida.');
      if (v === null || v === undefined) delete values[k]; else values[k] = v;
    }
    if (Buffer.byteLength(JSON.stringify(values)) > MAX_BYTES) throw new Error('Configurações grandes demais.');
    cache = { ...cur, exists: true, values };
    await write();
    return true;
  }

  /** Primeira abertura: grava o que a interface tinha no localStorage. Só uma vez; depois, o arquivo manda. */
  async function migrate(values) {
    const cur = loadSync();
    if (cur.exists) return { migrated: false, values: cur.values };
    const v = normalizeValues(values);
    if (Buffer.byteLength(JSON.stringify(v)) > MAX_BYTES) throw new Error('Configurações grandes demais.');
    cache = { exists: true, values: v, migrated: { from: 'localStorage', at: now(), keys: Object.keys(v).length } };
    await write();
    return { migrated: true, values: v };
  }

  /** Espera as gravações pendentes (ao fechar o app e nos testes). */
  const flush = () => queue;

  function register(handle, ipcMain) {
    ipcMain.on('settings:loadSync', (e) => {
      try { e.returnValue = loadSync(); } catch { e.returnValue = { exists: false, values: {} }; }
    });
    handle('settings:set', (patch) => set(patch));
    handle('settings:migrate', (values) => migrate(values));
  }

  return { loadSync, set, migrate, flush, register, paths: { FILE } };
}

module.exports = { createSettings, normalizeValues };
