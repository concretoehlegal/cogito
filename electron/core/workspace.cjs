'use strict';
/*
 * COGITO — registro de objetos (etapa 1.0-e; ADR-003, ADR-004, docs/DATA_MODEL.md).
 *
 * Aponta para os arquivos do usuário, sem movê-los nem mudar o formato deles:
 *   Livros/<id>/livro.json      → kind 'livro', módulo 'writer'
 *   Planejador/<id>/plano.json  → kind 'campanha', módulo 'rpg'
 *   Memorias/<título>.md        → kind 'nota', módulo 'quadro' (1.1-c; lidas por electron/core/notes.cjs, `env.notes`)
 *   Quadros/<id>/quadro.json    → kind 'quadro', módulo 'quadro' (1.1-d; electron/core/boards.cjs)
 * Arquivos próprios, em <dados>/.cogito/:
 *   indice.json  — o índice; pode ser apagado: é refeito varrendo as pastas a cada listagem;
 *   estado.json  — o que só o usuário sabe (favoritos, últimas aberturas); gravação atômica com .bak.
 * Lixeira do COGITO (decisão de 2026-12-03): excluir move a pasta inteira para <dados>/Lixeira/<id>-<data> e grava ao
 * lado uma ficha <id>-<data>.json (tipo, nome, de onde veio, quando); restaurar devolve a pasta ao lugar com o mesmo id;
 * esvaziar manda para a lixeira do sistema. Itens antigos da pasta Lixeira (sem ficha) são reconhecidos pelo conteúdo.
 * Uma nota excluída vai, sozinha, para uma pasta <id>-<data> na Lixeira (com a ficha ao lado, como os outros); restaurar
 * a devolve a Memorias com o mesmo nome de arquivo.
 */
const path = require('node:path');
const fsp = require('node:fs').promises;
const crypto = require('node:crypto');

const ID_RE = /^[A-Za-z0-9_-]{4,60}$/;
const KINDS = {
  livro: { dir: 'Livros', file: 'livro.json', module: 'writer', title: (o) => o.title, valid: (o) => typeof o.title === 'string' && Array.isArray(o.chapters) },
  campanha: { dir: 'Planejador', file: 'plano.json', module: 'rpg', title: (o) => o.name || 'Campanha', valid: (o) => Array.isArray(o.nodes) && Array.isArray(o.links) },
  quadro: { dir: 'Quadros', file: 'quadro.json', module: 'quadro', title: (o) => o.name || 'Quadro', valid: (o) => Array.isArray(o.nodes) && Array.isArray(o.links) },
};
/** "um livro", "uma campanha"… para as mensagens. */
const A_KIND = { livro: 'um livro', campanha: 'uma campanha', quadro: 'um quadro', nota: 'uma nota' };
const MAX_OPENED = 200;
const PREFIX = { livro: 'livro', campanha: 'plano', quadro: 'quadro' };
/** Nome de um item da lixeira: <id>-AAAAMMDD-HHMMSS (também o formato antigo da pasta Lixeira). */
const ENTRY_RE = /^([A-Za-z0-9_-]{4,60})-(\d{8}-\d{6})$/;

function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}
const kindOf = (kind) => { const k = KINDS[kind]; if (!k) throw new Error('Tipo de objeto inválido.'); return k; };
const checkId = (id) => { if (!ID_RE.test(String(id))) throw new Error('Identificador inválido.'); return id; };
const exists = (p) => fsp.access(p).then(() => true, () => false);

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

  /** Varre as pastas e devolve uma entrada por livro, campanha, quadro ou nota legível (lê o .bak se o principal estiver ilegível). */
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
    if (env.notes) {
      for (const n of await env.notes.list().catch(() => [])) {
        out.push({ id: n.id, kind: 'nota', module: 'quadro', title: n.title.slice(0, 300), path: n.path, createdAt: n.createdAt, updatedAt: n.updatedAt, formatVersion: 1 });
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

  /* ───────────── lixeira ───────────── */
  const TRASH = path.join(DATA, 'Lixeira');

  /** Pasta nova na lixeira para o id (não repete nome). */
  async function newEntry(id) {
    await fsp.mkdir(TRASH, { recursive: true });
    let entry = `${id}-${stamp()}`;
    for (let i = 1; await exists(path.join(TRASH, entry)); i++) entry = `${id}-${stamp(new Date(Date.now() + i * 1000))}`;
    return entry;
  }

  /** Move a pasta do livro, campanha ou quadro (ou o arquivo da nota) para a Lixeira do COGITO, com a ficha ao lado. */
  async function trashObject(kind, id) {
    if (kind === 'nota') {
      checkId(id);
      if (!env.notes) throw new Error('Tipo de objeto inválido.');
      const file = await env.notes.fileOf(id);
      const name = path.basename(file);
      const entry = await newEntry(id);
      await fsp.mkdir(path.join(TRASH, entry));
      await renameRetry(file, path.join(TRASH, entry, name));
      await writeJsonAtomic(path.join(TRASH, `${entry}.json`), { version: 1, entry, id, kind, title: name.replace(/\.md$/i, ''), from: path.posix.join('Memorias', name), trashedAt: Date.now() }, false);
      return 'Lixeira do COGITO';
    }
    const k = kindOf(kind); checkId(id);
    const src = path.join(DATA, k.dir, id);
    if (!(await exists(src))) throw new Error('Não encontrado.');
    let title = id;
    for (const f of [path.join(src, k.file), path.join(src, `${k.file}.bak`)]) { try { const o = await readJson(f); if (k.valid(o)) { title = String(k.title(o)); break; } } catch { /* próximo */ } }
    const entry = await newEntry(id);
    await renameRetry(src, path.join(TRASH, entry));
    await writeJsonAtomic(path.join(TRASH, `${entry}.json`), { version: 1, entry, id, kind, title, from: path.posix.join(k.dir, id), trashedAt: Date.now() }, false);
    return 'Lixeira do COGITO';
  }

  /** Itens da lixeira que são livros ou campanhas (com ficha, ou antigos reconhecidos pelo conteúdo). */
  async function trashList() {
    let dirs = [];
    try { dirs = await fsp.readdir(TRASH, { withFileTypes: true }); } catch { return []; }
    const out = [];
    for (const d of dirs) {
      const m = d.isDirectory() && ENTRY_RE.exec(d.name);
      if (!m) continue;
      const dir = path.join(TRASH, d.name);
      let card = null;
      try { card = await readJson(path.join(TRASH, `${d.name}.json`)); } catch { /* item antigo, sem ficha */ }
      if (card && (KINDS[card.kind] || card.kind === 'nota') && card.id === m[1]) {
        out.push({ entry: d.name, id: card.id, kind: card.kind, title: String(card.title || card.id), trashedAt: Number(card.trashedAt) || 0, legacy: false, ...(card.kind === 'nota' ? { from: String(card.from || '') } : {}) });
        continue;
      }
      for (const [kind, k] of Object.entries(KINDS)) {
        let o = null;
        try { o = await readJson(path.join(dir, k.file)); } catch { continue; }
        if (!k.valid(o)) continue;
        const st = await fsp.stat(dir);
        out.push({ entry: d.name, id: m[1], kind, title: String(k.title(o)), trashedAt: st.mtimeMs, legacy: true });
        break;
      }
    }
    return out.sort((a, b) => b.trashedAt - a.trashedAt);
  }

  /** Devolve o item ao lugar de origem, com o mesmo id. */
  async function trashRestore(entry) {
    if (!ENTRY_RE.test(String(entry))) throw new Error('Item inválido.');
    const item = (await trashList()).find((x) => x.entry === entry);
    if (!item) throw new Error('Item não está na lixeira.');
    if (item.kind === 'nota') {
      const name = path.basename(item.from || `${item.title}.md`);
      if (!/\.md$/i.test(name) || name.startsWith('.')) throw new Error('Item inválido.');
      const dest = path.join(DATA, 'Memorias', name);
      if (await exists(dest)) throw new Error('Já existe uma nota com esse nome em Memorias.');
      await fsp.mkdir(path.dirname(dest), { recursive: true });
      await renameRetry(path.join(TRASH, entry, name), dest);
      await fsp.rm(path.join(TRASH, entry), { recursive: true, force: true });
      await fsp.rm(path.join(TRASH, `${entry}.json`), { force: true });
      return { kind: item.kind, id: item.id, title: item.title };
    }
    const k = KINDS[item.kind];
    const dest = path.join(DATA, k.dir, item.id);
    if (await exists(dest)) throw new Error(`Já existe ${A_KIND[item.kind]} com esse identificador.`);
    await fsp.mkdir(path.dirname(dest), { recursive: true });
    await renameRetry(path.join(TRASH, entry), dest);
    await fsp.rm(path.join(TRASH, `${entry}.json`), { force: true });
    return { kind: item.kind, id: item.id, title: item.title };
  }

  /** Manda para a lixeira do sistema os itens reconhecidos da Lixeira do COGITO (o resto da pasta não é tocado). */
  async function trashEmpty() {
    if (typeof env.osTrash !== 'function') throw new Error('Lixeira do sistema indisponível.');
    let n = 0;
    for (const item of await trashList()) {
      await env.osTrash(path.join(TRASH, item.entry));
      await fsp.rm(path.join(TRASH, `${item.entry}.json`), { force: true });
      n++;
    }
    return n;
  }

  /* ───────────── duplicar ───────────── */

  /**
   * Copia o livro, campanha ou quadro com um id novo e "(cópia)" no nome, com imagens, anexos e arquivos; sem backups nem .bak.
   * O id antigo é trocado pelo novo dentro do arquivo principal (os endereços das imagens dos livros levam o id).
   */
  async function duplicate(kind, id) {
    if (kind === 'nota') { checkId(id); if (!env.notes) throw new Error('Tipo de objeto inválido.'); return { kind, ...(await env.notes.duplicate(id)) }; }
    const k = kindOf(kind); checkId(id);
    const src = path.join(DATA, k.dir, id);
    const text = await fsp.readFile(path.join(src, k.file), 'utf8');
    const o = JSON.parse(text);
    if (!k.valid(o)) throw new Error('Arquivo inválido.');
    const newId = `${PREFIX[kind]}-${crypto.randomBytes(6).toString('hex')}`;
    const tmp = path.join(DATA, k.dir, `.${newId}.tmp`);
    await fsp.cp(src, tmp, {
      recursive: true,
      filter: (s) => { const rel = path.relative(src, s); return !(rel === 'backups' || rel.startsWith(`backups${path.sep}`) || /\.(bak|tmp)$/.test(rel) || /corrompido/.test(rel)); },
    });
    const copy = JSON.parse(text.split(id).join(newId));
    const now = Date.now();
    copy.id = newId; copy.createdAt = now; copy.updatedAt = now;
    if (kind === 'livro') copy.title = `${o.title} (cópia)`; else copy.name = `${k.title(o)} (cópia)`;
    await fsp.writeFile(path.join(tmp, k.file), JSON.stringify(copy), 'utf8');
    await renameRetry(tmp, path.join(DATA, k.dir, newId));
    return { kind, id: newId, title: String(k.title(copy)) };
  }

  function register(handle) {
    handle('objects:list', () => list());
    handle('objects:favorite', (id, on) => setFavorite(id, !!on));
    handle('objects:touch', (id) => touch(id));
    handle('objects:duplicate', (kind, id) => duplicate(kind, id));
    handle('trash:list', () => trashList());
    handle('trash:restore', (entry) => trashRestore(entry));
    handle('trash:empty', () => trashEmpty());
  }

  return { list, scan, setFavorite, touch, trashObject, trashList, trashRestore, trashEmpty, duplicate, register, paths: { META, INDEX, STATE, TRASH } };
}

module.exports = { createWorkspace, normalizeState, writeJsonAtomic };
