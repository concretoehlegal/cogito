'use strict';
/*
 * COGITO — cópia de segurança antes da primeira abertura da 1.0 (ADR-004; cópia completa, decisão de 2026-12-03).
 *
 * Na primeira abertura desta versão, copia a pasta de dados inteira para
 *   <pasta acima dos dados>/COGITO-copia-antes-da-1.0-AAAAMMDD-HHMMSS/
 * Copia, nunca move. Antes, confere o espaço livre (sem espaço: avisa e não copia; tenta de novo na próxima abertura).
 * Depois, confere quantidade de arquivos e bytes; se não bater, apaga só a cópia incompleta (que ele mesmo criou) e
 * tenta de novo na próxima abertura. O resultado fica em <dados>/.cogito/copia-1.0.json, para não repetir.
 * Sem dados (instalação nova), não há o que copiar: só anota. A pasta .cogito fica de fora: não é dado do usuário, e sim
 * o que a própria 1.0 cria (índice, favoritos, recentes) — inclusive enquanto a cópia acontece.
 */
const path = require('node:path');
const fsp = require('node:fs').promises;

const MARGIN = 20 * 1024 * 1024;

function stamp(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

const SKIP = new Set(['.cogito']);

/** Conta arquivos e bytes de uma pasta (links simbólicos não são seguidos); `top` pula a .cogito no primeiro nível. */
async function walk(dir, top = false) {
  let files = 0; let bytes = 0;
  let entries = [];
  try { entries = await fsp.readdir(dir, { withFileTypes: true }); } catch { return { files, bytes }; }
  for (const e of entries) {
    if (top && SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const r = await walk(p); files += r.files; bytes += r.bytes; }
    else if (e.isFile()) { files++; bytes += (await fsp.stat(p)).size; }
  }
  return { files, bytes };
}

const defaultFree = (dir) => fsp.statfs(dir).then((s) => s.bavail * s.bsize);

function createBackup10(env) {
  const DATA = env.dataDir;
  const PARENT = path.dirname(DATA);
  const MARKER = path.join(DATA, '.cogito', 'copia-1.0.json');
  const freeBytes = env.freeBytes || defaultFree;
  const now = env.now || (() => new Date());
  let running = null;

  async function readMarker() { try { return JSON.parse(await fsp.readFile(MARKER, 'utf8')); } catch { return null; } }
  async function writeMarker(o) {
    await fsp.mkdir(path.dirname(MARKER), { recursive: true });
    const tmp = `${MARKER}.tmp`;
    await fsp.writeFile(tmp, `${JSON.stringify({ version: 1, ...o }, null, 1)}\n`, 'utf8');
    await fsp.rename(tmp, MARKER);
  }

  async function runOnce() {
    const done = await readMarker();
    if (done && (done.state === 'feita' || done.state === 'nada')) return { ...done, fresh: false };
    const src = await walk(DATA, true);
    if (src.files === 0) { await writeMarker({ state: 'nada', at: Date.now() }); return { state: 'nada', fresh: true }; }
    const need = src.bytes + MARGIN;
    const free = await freeBytes(PARENT).catch(() => Infinity);
    if (free < need) return { state: 'sem-espaco', need, free, fresh: true };
    let dest = path.join(PARENT, `COGITO-copia-antes-da-1.0-${stamp(now())}`);
    for (let i = 1; await fsp.access(dest).then(() => true, () => false); i++) dest = `${dest.replace(/-\d+$/, '')}-${i}`;
    try {
      const skip = [...SKIP].map((n) => path.join(DATA, n));
      await fsp.cp(DATA, dest, { recursive: true, errorOnExist: true, force: false, preserveTimestamps: true, filter: (s) => !skip.some((k) => s === k || s.startsWith(k + path.sep)) });
      const got = await walk(dest, true);
      if (got.files !== src.files || got.bytes !== src.bytes) {
        await fsp.rm(dest, { recursive: true, force: true });
        return { state: 'falhou', motivo: `a cópia não conferiu (${got.files} de ${src.files} arquivos)`, fresh: true };
      }
    } catch (e) {
      await fsp.rm(dest, { recursive: true, force: true }).catch(() => {});
      return { state: 'falhou', motivo: e.message, fresh: true };
    }
    const result = { state: 'feita', dest, files: src.files, bytes: src.bytes, at: Date.now() };
    await writeMarker(result);
    return { ...result, fresh: true };
  }

  /** Faz a cópia se ainda não foi feita (chamadas simultâneas esperam a mesma). */
  function run() {
    running ??= runOnce().finally(() => { running = null; });
    return running;
  }

  return { run, paths: { MARKER, PARENT } };
}

module.exports = { createBackup10, walk };
