'use strict';
/*
 * COGITO — Memórias: notas em Markdown (etapa 1.1-c; ADR-021, docs/DATA_MODEL.md).
 *
 * Cada nota é um arquivo legível em <dados>/Memorias/<título>.md. O título é o nome do arquivo. No topo, um cabeçalho
 * YAML curto (o mesmo do Obsidian):
 *   ---
 *   id: nota-0123456789ab
 *   tags: [viagem, ideias]
 *   ---
 * Outras linhas do cabeçalho (de outros programas) são mantidas como estão.
 * Nota criada fora do app, sem cabeçalho: é lida como está e ganha um id derivado do nome do arquivo; o cabeçalho só é
 * escrito quando a nota é editada e gravada no app (ADR-021, detalhes da 1.1-c). O texto é gravado como foi digitado,
 * com o fim de linha (CRLF ou LF) e o BOM que o arquivo já tinha.
 * Gravação atômica (temporário + troca); a versão anterior vai para <dados>/.cogito/bak-memorias/<arquivo> (fora da
 * pasta das notas, para ela continuar limpa). Se o arquivo mudou fora do app desde que foi aberto, nada é sobrescrito:
 * o texto do app vai para uma nota nova "<título> (conflito AAAAMMDD-HHMMSS)".
 * Renomear muda o nome do arquivo e atualiza os [[Título antigo]] das outras notas (ADR-021, item 4).
 * Só a pasta Memorias em si (sem subpastas) na 1.1.
 */
const path = require('node:path');
const fsp = require('node:fs').promises;
const crypto = require('node:crypto');

const DIR_NAME = 'Memorias';
const MAX_BYTES = 5 * 1024 * 1024;
const ID_RE = /^nota-[0-9a-f]{12}$/;
/** Caracteres que o Windows não aceita em nomes de arquivo e os que quebram links [[…]]. */
// eslint-disable-next-line no-control-regex
const BAD_TITLE = /[<>:"/\\|?*[\]#^\u0000-\u001f]/;
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}
async function renameRetry(from, to) {
  let last;
  for (let i = 0; i < 6; i++) {
    try { await fsp.rename(from, to); return; } catch (e) { last = e; if (!['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) break; await new Promise((r) => setTimeout(r, 80 * (i + 1))); }
  }
  throw last;
}

/** Id de uma nota sem cabeçalho: estável enquanto o arquivo tiver o mesmo nome. */
const derivedId = (file) => `nota-${crypto.createHash('sha1').update(file.normalize('NFC').toLowerCase()).digest('hex').slice(0, 12)}`;
const newId = () => `nota-${crypto.randomBytes(6).toString('hex')}`;

/** Título aceito como nome de arquivo e como link; devolve o título limpo ou lança o motivo. */
function checkTitle(t) {
  const title = String(t ?? '').normalize('NFC').trim();
  if (!title) throw new Error('Dê um nome à nota.');
  if (title.length > 120) throw new Error('Nome longo demais (até 120 caracteres).');
  if (BAD_TITLE.test(title)) throw new Error('O nome não pode ter < > : " / \\ | ? * [ ] # ^');
  if (/[. ]$/.test(title) || title.startsWith('.')) throw new Error('O nome não pode começar com ponto nem terminar com ponto ou espaço.');
  if (RESERVED.test(title)) throw new Error('Esse nome é reservado pelo Windows.');
  return title;
}

/* ───────────── cabeçalho YAML ───────────── */

const unquote = (v) => { const s = v.trim(); return /^(["']).*\1$/.test(s) ? s.slice(1, -1) : s; };
const cleanTag = (t) => String(t).trim().replace(/^#/, '').replace(/\s+/g, '-').slice(0, 60);
function uniqTags(list) { const out = []; const seen = new Set(); for (const t of list) { const c = cleanTag(t); if (c && !seen.has(c.toLowerCase())) { seen.add(c.toLowerCase()); out.push(c); } } return out.slice(0, 50); }

/**
 * Separa cabeçalho e texto. Tolerante: sem cabeçalho (ou cabeçalho sem fim), tudo é texto.
 * Devolve { id, tags, other (linhas do cabeçalho que não são id nem tags), body, hasHeader, eol, bom }.
 */
function parseNote(raw) {
  let text = String(raw ?? '');
  const bom = text.charCodeAt(0) === 0xfeff; if (bom) text = text.slice(1);
  const eol = /\r\n/.test(text) ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const out = { id: null, tags: [], other: [], body: text.replace(/\r\n/g, '\n'), hasHeader: false, eol, bom };
  if (lines[0] !== '---') return out;
  const end = lines.findIndex((l, i) => i > 0 && (l === '---' || l === '...'));
  if (end < 0) return out;
  const head = lines.slice(1, end);
  for (let i = 0; i < head.length; i++) {
    const m = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(head[i]);
    if (m && m[1] === 'id') { const v = unquote(m[2]); if (ID_RE.test(v)) out.id = v; else out.other.push(head[i]); continue; }
    if (m && (m[1] === 'tags' || m[1] === 'tag')) {
      const v = m[2].trim(); const list = [];
      if (v.startsWith('[')) list.push(...v.replace(/^\[|\]$/g, '').split(',').map(unquote));
      else if (v) list.push(...v.split(/[,\s]+/).map(unquote));
      while (i + 1 < head.length && /^\s*-\s+/.test(head[i + 1])) list.push(unquote(head[++i].replace(/^\s*-\s+/, '')));
      out.tags = uniqTags(list);
      continue;
    }
    out.other.push(head[i]);
  }
  out.hasHeader = true;
  out.body = lines.slice(end + 1).join('\n');
  return out;
}

const yamlTag = (t) => (/^[\p{L}\p{N}_/-]+$/u.test(t) ? t : JSON.stringify(t));
/** Monta o arquivo: cabeçalho (id, tags e as outras linhas) + texto, no fim de linha e BOM originais. */
function serializeNote({ id, tags = [], other = [], body = '', eol = '\n', bom = false }) {
  const head = ['---', `id: ${id}`, ...(tags.length ? [`tags: [${tags.map(yamlTag).join(', ')}]`] : []), ...other, '---'];
  const text = `${head.join('\n')}\n${String(body).replace(/\r\n/g, '\n')}`;
  return (bom ? '﻿' : '') + (eol === '\r\n' ? text.replace(/\n/g, '\r\n') : text);
}

/* ───────────── links [[…]] ───────────── */

const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const LINK = /\[\[([^\]\n]{1,200})\]\]/g;
/** Alvo de um link: o que vem antes de | (apelido) e de # (seção). */
const targetOf = (inner) => inner.split('|')[0].split('#')[0].trim();
/** Troca os [[Antigo]], [[Antigo|apelido]] e [[Antigo#seção]] por Novo, mantendo apelido e seção. */
function replaceLinks(body, oldTitle, newTitle) {
  let n = 0; const o = norm(oldTitle);
  const text = String(body).replace(LINK, (all, inner) => {
    const t = targetOf(inner);
    if (norm(t) !== o) return all;
    n++; return `[[${newTitle}${inner.slice(inner.indexOf(t) + t.length)}]]`;
  });
  return { text, n };
}

function createNotes(env) {
  const DIR = path.join(env.dataDir, DIR_NAME);
  const BAK = path.join(env.dataDir, '.cogito', 'bak-memorias');
  const now = env.now || (() => Date.now());
  /** Texto de cada nota como o app o viu pela última vez (para perceber mudanças feitas fora). */
  const known = new Map();
  let queue = Promise.resolve();
  const serial = (job) => { const next = queue.then(job, job); queue = next.catch(() => {}); return next; };

  async function writeAtomic(file, text) {
    await fsp.mkdir(path.dirname(file), { recursive: true });
    const tmp = path.join(path.dirname(file), `.${path.basename(file)}.tmp`);
    const fh = await fsp.open(tmp, 'w');
    try { await fh.writeFile(text, 'utf8'); await fh.sync(); } finally { await fh.close(); }
    try { await fsp.mkdir(BAK, { recursive: true }); await fsp.copyFile(file, path.join(BAK, path.basename(file))); } catch { /* sem versão anterior */ }
    await renameRetry(tmp, file);
  }

  /** Arquivos .md da pasta (sem ocultos nem temporários), com o id de cada um. */
  async function scanFiles() {
    let ents = [];
    try { ents = await fsp.readdir(DIR, { withFileTypes: true }); } catch { return []; }
    const out = [];
    for (const e of ents) {
      if (!e.isFile() || e.name.startsWith('.') || !/\.md$/i.test(e.name)) continue;
      const file = path.join(DIR, e.name);
      const st = await fsp.stat(file).catch(() => null);
      if (!st) continue;
      const big = st.size > MAX_BYTES;
      const raw = big ? '' : await fsp.readFile(file, 'utf8').catch(() => null);
      if (raw === null) continue;
      const p = parseNote(raw);
      out.push({ file: e.name, raw, big, st, ...p, id: p.id || derivedId(e.name) });
    }
    // Dois arquivos com o mesmo id (cópia feita fora do app): o segundo fica com o id derivado do nome.
    const seen = new Set();
    for (const n of out.sort((a, b) => a.file.localeCompare(b.file))) { if (seen.has(n.id)) n.id = derivedId(n.file); seen.add(n.id); }
    return out;
  }
  const entryOf = (n) => ({
    id: n.id, title: n.file.replace(/\.md$/i, ''), file: n.file, path: path.posix.join(DIR_NAME, n.file), tags: n.tags, body: n.body,
    hasHeader: n.hasHeader, tooBig: n.big, createdAt: Math.round(n.st.birthtimeMs || n.st.ctimeMs), updatedAt: Math.round(n.st.mtimeMs),
  });
  async function find(id) {
    if (!ID_RE.test(String(id))) throw new Error('Identificador inválido.');
    const n = (await scanFiles()).find((x) => x.id === id);
    if (!n) throw new Error('Nota não encontrada.');
    return n;
  }
  const taken = async (title, except) => (await scanFiles()).some((x) => x.file.toLowerCase() === `${title}.md`.toLowerCase() && x.file !== except);
  async function freeTitle(base) {
    for (let i = 1; ; i++) { const t = i === 1 ? base : `${base} ${i}`; if (!(await taken(t))) return t; }
  }

  /** Todas as notas, com o texto (para a busca, as etiquetas e o "citado por"). */
  const list = async () => (await scanFiles()).map(entryOf);

  async function load(id) {
    const n = await find(id);
    if (n.big) throw new Error('Nota grande demais para abrir no COGITO (mais de 5 MB).');
    known.set(id, n.raw);
    return entryOf(n);
  }

  /** Grava texto e etiquetas. Se o arquivo mudou fora do app, grava numa nota de conflito em vez de sobrescrever. */
  const save = (id, patch) => serial(async () => {
    const n = await find(id);
    const body = String(patch?.body ?? n.body);
    if (Buffer.byteLength(body) > MAX_BYTES) throw new Error('Nota grande demais (até 5 MB).');
    const tags = Array.isArray(patch?.tags) ? uniqTags(patch.tags) : n.tags;
    const base = known.get(id);
    if (base !== undefined && base !== n.raw) {
      const title = await freeTitle(`${n.file.replace(/\.md$/i, '')} (conflito ${stamp(new Date(now()))})`);
      const cid = newId();
      const text = serializeNote({ id: cid, tags, other: [], body, eol: n.eol, bom: n.bom });
      await writeAtomic(path.join(DIR, `${title}.md`), text);
      return { conflict: { id: cid, title }, savedAt: now() };
    }
    const text = serializeNote({ id: n.id, tags, other: n.other, body, eol: n.eol, bom: n.bom });
    if (text !== n.raw) await writeAtomic(path.join(DIR, n.file), text);
    known.set(id, text);
    return { savedAt: now() };
  });

  /** Nota nova (vazia) com um nome livre. Sem nome (ou com algo que não é texto, como o evento do IPC), "Nova nota". */
  const create = (title) => serial(async () => {
    const t = await freeTitle(checkTitle(typeof title === 'string' && title.trim() ? title : 'Nova nota'));
    const id = newId();
    await fsp.mkdir(DIR, { recursive: true });
    const text = serializeNote({ id, body: '' });
    await writeAtomic(path.join(DIR, `${t}.md`), text);
    known.set(id, text);
    return { id, title: t };
  });

  /** Renomeia o arquivo e atualiza os links das outras notas. Devolve quantas notas foram atualizadas. */
  const rename = (id, title) => serial(async () => {
    const n = await find(id);
    const t = checkTitle(title);
    const oldTitle = n.file.replace(/\.md$/i, '');
    if (t === oldTitle) return { id, title: t, updated: 0 };
    if (await taken(t, n.file)) throw new Error('Já existe uma nota com esse nome.');
    // Sem cabeçalho, o id vem do nome: grava o cabeçalho antes, para o id (favoritos, recentes) não mudar.
    if (!n.hasHeader) { const text = serializeNote({ id: n.id, tags: n.tags, other: n.other, body: n.body, eol: n.eol, bom: n.bom }); await writeAtomic(path.join(DIR, n.file), text); known.set(id, text); }
    const tmp = path.join(DIR, `.${n.id}.renomeando`);
    await renameRetry(path.join(DIR, n.file), tmp); // em duas etapas: no Windows, mudar só maiúsculas falha direto
    await renameRetry(tmp, path.join(DIR, `${t}.md`));
    let updated = 0;
    for (const o of await scanFiles()) {
      if (o.id === id || o.big) continue;
      const r = replaceLinks(o.body, oldTitle, t);
      if (!r.n) continue;
      const text = serializeNote({ id: o.id, tags: o.tags, other: o.other, body: r.text, eol: o.eol, bom: o.bom });
      // Nota de fora sem cabeçalho: continua sem cabeçalho (só o link muda).
      await writeAtomic(path.join(DIR, o.file), o.hasHeader ? text : (o.bom ? '﻿' : '') + (o.eol === '\r\n' ? r.text.replace(/\n/g, '\r\n') : r.text));
      if (known.has(o.id)) known.set(o.id, await fsp.readFile(path.join(DIR, o.file), 'utf8'));
      updated++;
    }
    return { id, title: t, updated };
  });

  /** Cópia com id novo e "(cópia)" no nome; o resto do arquivo (etiquetas, cabeçalho, texto) igual. */
  const duplicate = (id) => serial(async () => {
    const n = await find(id);
    if (n.big) throw new Error('Nota grande demais para duplicar.');
    const title = await freeTitle(`${n.file.replace(/\.md$/i, '')} (cópia)`);
    const cid = newId();
    await writeAtomic(path.join(DIR, `${title}.md`), serializeNote({ id: cid, tags: n.tags, other: n.other, body: n.body, eol: n.eol, bom: n.bom }));
    return { id: cid, title };
  });

  /** Caminho do arquivo de uma nota (para a lixeira e para mostrar na pasta). */
  const fileOf = async (id) => path.join(DIR, (await find(id)).file);

  function register(handle) {
    handle('notes:list', () => list());
    handle('notes:load', (id) => load(id));
    handle('notes:save', (id, patch) => save(id, patch));
    handle('notes:create', (title) => create(title));
    handle('notes:rename', (id, title) => rename(id, title));
  }

  return { list, load, save, create, rename, duplicate, fileOf, scanFiles, register, paths: { DIR, BAK } };
}

module.exports = { createNotes, parseNote, serializeNote, replaceLinks, checkTitle, derivedId, DIR_NAME };
