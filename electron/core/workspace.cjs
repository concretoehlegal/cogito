'use strict';
/*
 * COGITO — registro de objetos (etapa 1.0-e; ADR-003, ADR-004, docs/DATA_MODEL.md).
 *
 * Aponta para os arquivos do usuário, sem movê-los nem mudar o formato deles:
 *   Livros/<id>/livro.json      → kind 'livro', módulo 'writer'
 *   Planejador/<id>/plano.json  → kind 'campanha', módulo 'rpg'
 * Arquivos próprios, em <dados>/.cogito/:
 *   indice.json  — o índice; pode ser apagado: é refeito varrendo as pastas a cada listagem;
 *   estado.json  — o que só o usuário sabe (favoritos, últimas aberturas); gravação atômica com .bak.
 */
const path = require('node:path');
const fsp = require('node:fs').promises;

const ID_RE = /^[A-Za-z0-9_-]{4,60}$/;
const KINDS = {
  livro: { dir: 'Livros', file: 'livro.json', module: 'writer', title: (o) => o.title, valid: (o) => typeof o.title === 'string' && Array.isArray(o.chapters) },
  campanha: { dir: 'Planejador', file: 'plano.json', module: 'rpg', title: (o) => o.name || 'Campanha', valid: (o) => Array.isArray(o.nodes) && Array.isArray(o.links) },
};
const MAX_OPENED = 200;

async function renameRetry(from, to) {
  let last;
  for (let i = 0; i < 6; i++) {
    try { await fsp.rename(from, to); return; } catch (e) { last = e; if (!['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) break; await new Promise((r) => setTimeout(r, 80 * (i + 1))); }
  }
  throw last;
}

/** Grava JSON por temporário + troca; com `keepBak`, a versão anterior íntegra vira .bak. */
async function writeJsonAtomic(file, data, keepBak) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  const fh = await fsp.open(tmp, 'w');
  try { await fh.writeFile(`${JSON.stringify(data, null, 1)}\n`, 'utf8'); await fh.sync(); } finally { await fh.close(); }
  if (keepBak) { try { JSON.parse(await fsp.readFile(file, 'utf8')); await fsp.copyFile(file, `${file}.bak`); } catch { /* sem versão anterior válida */ } }
  await renameRetry(tmp, file);
}

async function readJson(file) { return JSON.parse(await fsp.readFile(file, 'utf8')); }

/** Estado do usuário, tolerante: campos ausentes ou estranhos viram vazios. */
function normalizeState(o) {
  const favorites = {}; const opened = {};
  if (o && typeof o === 'object') {
    for (const [k, v] of Object.entries(o.favorites || {})) if (ID_RE.test(k) && v === true) favorites[k] = true;
    for (const [k, v] of Object.entries(o.opened || {})) if (ID_RE.test(k) && Number.isFinite(v) && v > 0) opened[k] = v;
  }
  return { version: 1, favorites, opened };
}

function createWorkspace(env) {
  const DATA = env.dataDir;
  const META = path.join(DATA, '.cogito');
  const INDEX = path.join(META, 'indice.json');
  const STATE = path.join(META, 'estado.json');
  let state = null;
  let queue = Promise.resolve();
  /** Uma gravação do estado por vez, na ordem. */
  const serial = (job) => { const next = queue.then(job, job); queue = next.catch(() => {}); return next; };

  async function loadState() {
    if (state) return state;
    try { state = normalizeState(await readJson(STATE)); }
    catch { try { state = normalizeState(await readJson(`${STATE}.bak`)); } catch { state = normalizeState(null); } }
    return state;
  }
  const saveState = () => writeJsonAtomic(STATE, state, true);

  /** Varre as pastas e devolve uma entrada por livro ou campanha legível (lê o .bak se o principal estiver ilegível). */
  async function scan() {
    const out = [];
    for (const [kind, k] of Object.entries(KINDS)) {
      let dirs = [];
      try { dirs = await fsp.readdir(path.join(DATA, k.dir), { withFileTypes: true }); } catch { continue; }
      for (const d of dirs) {
        if (!d.isDirectory() || !ID_RE.test(d.name)) continue;
        const rel = path.posix.join(k.dir, d.name, k.file);
        const file = path.join(DATA, rel);
        let o = null;
        for (const f of [file, `${file}.bak`]) { try { const x = await readJson(f); if (k.valid(x)) { o = x; break; } } catch { /* tenta o próximo */ } }
        if (!o) continue;
        out.push({
          id: d.name, kind, module: k.module, title: String(k.title(o)).slice(0, 300), path: rel,
          createdAt: Number(o.createdAt) || 0, updatedAt: Number(o.updatedAt) || 0, formatVersion: Number(o.version) || 1,
        });
      }
    }
    return out;
  }

  /** Lista os objetos com favorito e última abertura, e regrava o índice. */
  async function list() {
    const [items, st] = await Promise.all([scan(), loadState()]);
    const entries = items.map((e) => ({ ...e, favorite: !!st.favorites[e.id], openedAt: st.opened[e.id] || 0 }));
    await writeJsonAtomic(INDEX, { version: 1, builtAt: Date.now(), objects: items }, false).catch(() => { /* o índice é refeito na próxima */ });
    return entries;
  }

  const setFavorite = (id, on) => serial(async () => {
    if (!ID_RE.test(String(id))) throw new Error('Identificador inválido.');
    const st = await loadState();
    if (on) st.favorites[id] = true; else delete st.favorites[id];
    await saveState();
    return !!on;
  });

  /** Registra que o objeto foi aberto agora (para Recentes). Guarda só as últimas aberturas. */
  const touch = (id, at = Date.now()) => serial(async () => {
    if (!ID_RE.test(String(id))) throw new Error('Identificador inválido.');
    const st = await loadState();
    st.opened[id] = at;
    const keep = Object.entries(st.opened).sort((a, b) => b[1] - a[1]).slice(0, MAX_OPENED);
    st.opened = Object.fromEntries(keep);
    await saveState();
  });

  function register(handle) {
    handle('objects:list', () => list());
    handle('objects:favorite', (id, on) => setFavorite(id, !!on));
    handle('objects:touch', (id) => touch(id));
  }

  return { list, scan, setFavorite, touch, register, paths: { META, INDEX, STATE } };
}

module.exports = { createWorkspace, normalizeState };
