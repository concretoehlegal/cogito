/*
 * Gera os ícones do aplicativo a partir do desenho do Cogito (src/lib/cogito.ts, ADR-017):
 *   build/icon.svg · build/icon.png (512 px, janela) · build/icon.ico (16 a 256 px, instalador e .exe)
 * Quadrado escuro de cantos retos com o Cogito em pixels inteiros (escala inteira em cada tamanho). Em 16 e 32 px ele
 * sai sem os bracinhos, para caber com pixels inteiros. Só usa o Node (zlib), sem dependências.
 *
 *   npm run icons
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { COGITO_COLORS, EMOTE_ROWS, cogitoPixels, poseFor } from '../src/lib/cogito.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BG = '#121212'; const LINE = '#3a3a3a';
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];

// Pose de logo: olho aberto, olhando em frente, parado. Só o corpo e as pernas (linhas 0–11), sem balões.
const pose = poseFor({ frame: 0, reduced: true, asleep: false, blinking: false, happy: false, hop: false, doubt: false, point: null, gx: 0, gy: 0 });
const ALL = cogitoPixels(pose).filter(([, , k]) => k !== 'ink').map(([x, y, k]) => [x, y - EMOTE_ROWS, COGITO_COLORS[k]]);
const FULL = { cells: ALL, x0: 0, w: 18, h: 12 };
const COMPACT = { cells: ALL.filter(([x]) => x >= 2 && x <= 15), x0: 2, w: 14, h: 12 };

/** Desenho e escala de cada tamanho: o Cogito inteiro sempre que couber com pixels de 2 ou mais. */
function plan(size) {
  const room = size * 0.88;
  const sFull = Math.floor(room / FULL.w); const sComp = Math.floor(room / COMPACT.w);
  const art = sFull >= 2 || (sFull >= 1 && sComp <= sFull) ? FULL : COMPACT;
  const s = art === FULL ? sFull : sComp;
  return { art, s, ox: Math.floor((size - art.w * s) / 2), oy: Math.floor((size - art.h * s) / 2), border: Math.max(1, Math.round(size / 64)) };
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function raster(size) {
  const { art, s, ox, oy, border } = plan(size);
  const px = Buffer.alloc(size * size * 4);
  const fill = (x, y, w, h, hex) => {
    const [r, g, b] = rgb(hex);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const o = (j * size + i) * 4; px[o] = r; px[o + 1] = g; px[o + 2] = b; px[o + 3] = 255; }
  };
  fill(0, 0, size, size, LINE);
  fill(border, border, size - 2 * border, size - 2 * border, BG);
  for (const [x, y, c] of art.cells) fill(ox + (x - art.x0) * s, oy + y * s, s, s, c);
  return px;
}

function png(size, rgba) {
  const stride = size * 4 + 1; const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) rgba.copy(raw, y * stride + 1, y * size * 4, (y + 1) * size * 4);
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

function ico(images) {
  const head = Buffer.alloc(6); head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const dir = images.map(({ size, data }) => {
    const e = Buffer.alloc(16); e[0] = size >= 256 ? 0 : size; e[1] = size >= 256 ? 0 : size;
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(data.length, 8); e.writeUInt32LE(offset, 12);
    offset += data.length; return e;
  });
  return Buffer.concat([head, ...dir, ...images.map((i) => i.data)]);
}

function svg(size) {
  const { art, s, ox, oy, border } = plan(size);
  const rects = art.cells.map(([x, y, c]) => `<rect x="${ox + (x - art.x0) * s}" y="${oy + y * s}" width="${s}" height="${s}" fill="${c}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">\n` +
    `  <!-- Cogito, o mascote do COGITO (ADR-017). Gerado por scripts/icons.mjs: não edite à mão. -->\n` +
    `  <rect width="${size}" height="${size}" fill="${LINE}"/>\n  <rect x="${border}" y="${border}" width="${size - 2 * border}" height="${size - 2 * border}" fill="${BG}"/>\n  ` +
    rects.join('') + '\n</svg>\n';
}

const out = (name, data) => { fs.writeFileSync(path.join(ROOT, 'build', name), data); console.log(`build/${name} (${data.length} bytes)`); };
out('icon.svg', svg(512));
out('icon.png', png(512, raster(512)));
out('icon.ico', ico(ICO_SIZES.map((size) => ({ size, data: png(size, raster(size)) }))));
