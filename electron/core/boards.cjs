'use strict';
/*
 * COGITO — Quadros livres do pilar Quadro e Memórias (etapa 1.1-d; ADR-021, docs/DATA_MODEL.md).
 *
 * Cada quadro é uma pasta em <dados>/Quadros/quadro-<12 hex> com:
 *   quadro.json (+ .bak) — { version: 1, id, name, createdAt, updatedAt, view, nodes, links };
 *   imagens\             — imagens soltas ou coladas no quadro;
 *   backups\             — cópias automáticas (a cada 5 minutos de edição, até 30).
 * Os cartões ligados a uma nota guardam só o id da nota (`note`); o texto fica no .md das Memórias (ADR-021, 1.1-d).
 * Gravação atômica (temporário + troca), uma de cada vez por quadro. Campanhas do RPG continuam em Planejador\.
 */
const path = require('node:path');
const fsp = require('node:fs').promises;
const crypto = require('node:crypto');
const { writeJsonAtomic } = require('./workspace.cjs');

const DIR_NAME = 'Quadros';
const ID_RE = /^quadro-[0-9a-f]{12}$/;
const FILE_RE = /^img-[0-9a-f]{12}\.(png|jpe?g|webp|gif|bmp|svg)$/i;
const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg'];
const MAX_FILE = 25 * 1024 * 1024;
const BACKUP_INTERVAL = 5 * 60 * 1000;
const BACKUP_KEEP = 30;

// Remove caracteres de controle de textos vindos da interface (intencional).
// eslint-disable-next-line no-control-regex
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const isBoard = (o) => !!o && typeof o === 'object' && typeof o.id === 'string' && Array.isArray(o.nodes) && Array.isArray(o.links);
const uid = (p) => `${p}-${crypto.randomBytes(6).toString('hex')}`;

function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/** Quadro lido do disco, tolerante: campos ausentes ganham valores padrão; nada do que existe é descartado. */
function normalizeBoard(o, id) {
  const v = o.view && typeof o.view === 'object' ? o.view : {};
  const num = (x, d) => (Number.isFinite(x) ? x : d);
  return {
    ...o, version: 1, id, name: clean(o.name, 120) || 'Quadro',
    createdAt: num(o.createdAt, 0), updatedAt: num(o.updatedAt, 0),
    view: { x: num(v.x, 0), y: num(v.y, 0), zoom: num(v.zoom, 1) },
    nodes: o.nodes.filter((n) => n && typeof n === 'object' && typeof n.id === 'string'),
    links: o.links.filter((l) => l && typeof l === 'object' && typeof l.id === 'string'),
  };
}

function createBoards(env) {
  const DIR = path.join(env.dataDir, DIR_NAME);
  const now = env.now || Date.now;
  const safeId = (id) => { if (typeof id !== 'string' || !ID_RE.test(id)) throw new Error('Identificador inválido.'); return id; };
  const boardDir = (id) => path.join(DIR, safeId(id));
  const boardFile = (id) => path.join(boardDir(id), 'quadro.json');
  const imagesDir = (id) => path.join(boardDir(id), 'imagens');
  const queues = new Map();
  const lastBackup = new Map();
  /** Uma gravação por vez em cada quadro, na ordem. */
  const enqueue = (id, job) => { const next = (queues.get(id) || Promise.resolve()).then(job, job); queues.set(id, next.catch(() => {})); return next; };

  const metaOf = (b) => ({
    id: b.id, name: b.name, createdAt: b.createdAt, updatedAt: b.updatedAt,
    nodes: b.nodes.length, links: b.links.length, notes: b.nodes.filter((n) => typeof n.note === 'string').length,
  });

  async function read(id) {
    for (const f of [boardFile(id), `${boardFile(id)}.bak`]) {
      try { const o = JSON.parse(await fsp.readFile(f, 'utf8')); if (isBoard(o)) return normalizeBoard(o, id); } catch { /* tenta a cópia */ }
    }
    throw new Error('Não foi possível abrir este quadro.');
  }

  async function backup(id, data) {
    const t = now();
    if (t - (lastBackup.get(id) || 0) < BACKUP_INTERVAL) return;
    lastBackup.set(id, t);
    const dir = path.join(boardDir(id), 'backups');
    await fsp.mkdir(dir, { recursive: true });
    await fsp.writeFile(path.join(dir, `quadro-${stamp(new Date(t))}.json`), JSON.stringify(data), 'utf8');
    const names = (await fsp.readdir(dir)).filter((n) => /^quadro-\d{8}-\d{6}\.json$/.test(n)).sort().reverse();
    for (const old of names.slice(BACKUP_KEEP)) await fsp.rm(path.join(dir, old), { force: true });
  }

  /** Grava o quadro inteiro (vindo da interface). Devolve quando gravou. */
  async function save(board) {
    if (!isBoard(board)) throw new Error('Dados do quadro inválidos.');
    const id = safeId(board.id);
    return enqueue(id, async () => {
      const savedAt = now();
      const data = { ...normalizeBoard(board, id), updatedAt: savedAt };
      await writeJsonAtomic(boardFile(id), data, true);
      await backup(id, data).catch(() => {});
      return { savedAt };
    });
  }

  async function list() {
    let dirs = [];
    try { dirs = await fsp.readdir(DIR, { withFileTypes: true }); } catch { return []; }
    const out = [];
    for (const d of dirs) {
      if (!d.isDirectory() || !ID_RE.test(d.name)) continue;
      try { out.push(metaOf(await read(d.name))); } catch { /* pasta sem quadro legível */ }
    }
    return out.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /** Quadro novo e vazio. O nome que não é texto (como o evento do IPC) vira "Novo quadro". */
  async function create(name) {
    const t = now();
    const board = { version: 1, id: uid('quadro'), name: (typeof name === 'string' && clean(name, 120)) || 'Novo quadro', createdAt: t, updatedAt: t, view: { x: 0, y: 0, zoom: 1 }, nodes: [], links: [] };
    await save(board);
    return metaOf(board);
  }

  async function rename(id, name) {
    const n = typeof name === 'string' ? clean(name, 120) : '';
    if (!n) throw new Error('Dê um nome ao quadro.');
    return enqueue(safeId(id), async () => {
      const b = await read(id);
      b.name = n;
      await writeJsonAtomic(boardFile(id), b, true);
      return metaOf(b);
    });
  }

  async function copyImage(id, buf, ext) {
    ext = String(ext || '').toLowerCase();
    if (!IMAGE_EXT.includes(ext)) throw new Error('Só imagens podem ir para o quadro (PNG, JPG, WEBP, GIF, BMP ou SVG).');
    if (!buf.length || buf.length > MAX_FILE) throw new Error('Imagem vazia ou grande demais (máximo de 25 MB).');
    await fsp.access(boardFile(id));
    await fsp.mkdir(imagesDir(id), { recursive: true });
    const file = `${uid('img')}.${ext === 'jpeg' ? 'jpg' : ext}`;
    await fsp.writeFile(path.join(imagesDir(id), file), buf);
    return file;
  }
  /** Imagem vinda de arrastar ou colar (bytes). Devolve o nome do arquivo em imagens\. */
  const putFile = (id, name, bytes) => copyImage(safeId(id), Buffer.from(bytes || []), path.extname(String(name || '')).slice(1) || 'png');
  /** Imagens escolhidas numa janela do sistema. */
  async function pickImages(id) {
    safeId(id);
    const r = await env.dialog.showOpenDialog(env.getWin(), { title: 'Adicionar imagens', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Imagens', extensions: IMAGE_EXT }] });
    if (r.canceled) return [];
    const out = [];
    for (const f of r.filePaths) {
      const st = await fsp.stat(f);
      if (st.size > MAX_FILE) throw new Error('Imagem grande demais (máximo de 25 MB).');
      out.push({ file: await copyImage(id, await fsp.readFile(f), path.extname(f).slice(1)), name: path.basename(f, path.extname(f)) });
    }
    return out;
  }

  /** Arquivo de imagem de um quadro, para o protocolo interno do app (null se o nome não for de imagem do quadro). */
  const localFile = (id, name) => (ID_RE.test(String(id)) && FILE_RE.test(String(name)) ? path.join(DIR, id, 'imagens', name) : null);
  const flush = async () => { await Promise.all(queues.values()); };

  function register(handle) {
    handle('boards:list', () => list());
    handle('boards:load', (id) => read(safeId(id)));
    handle('boards:save', (board) => save(board));
    handle('boards:create', (name) => create(name));
    handle('boards:rename', (id, name) => rename(id, name));
    handle('boards:putFile', (id, name, bytes) => putFile(id, name, bytes));
    handle('boards:pickImages', (id) => pickImages(id));
  }

  return { list, read, save, create, rename, putFile, pickImages, localFile, flush, register, paths: { DIR } };
}

module.exports = { createBoards, normalizeBoard, ID_RE };
