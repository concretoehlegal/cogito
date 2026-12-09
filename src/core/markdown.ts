/*
 * Markdown simples (como no Obsidian), usado nos cartões do quadro e nas Memórias: títulos (# a ######), listas (- e
 * 1.), tarefas (- [ ] e - [x]), citações (>), blocos de código (```), linha (---), **negrito**, *itálico*, `código` e
 * [[links]]. Só para mostrar: o texto do arquivo nunca é reescrito por aqui.
 */
export type Block =
  | { k: 'h1' | 'h2' | 'h3' | 'p' | 'quote'; text: string }
  | { k: 'ul' | 'ol'; items: string[] }
  | { k: 'tasks'; items: { done: boolean; text: string }[] }
  | { k: 'code'; text: string }
  | { k: 'hr' };

export function blocksOf(src: string): Block[] {
  const out: Block[] = [];
  let para: string[] = [];
  let code: string[] | null = null;
  const flush = () => { if (para.length) { out.push({ k: 'p', text: para.join('\n') }); para = []; } };
  for (const raw of src.replace(/\r/g, '').split('\n')) {
    if (code) { if (/^\s*```/.test(raw)) { out.push({ k: 'code', text: code.join('\n') }); code = null; } else code.push(raw); continue; }
    const line = raw.trimEnd();
    let m: RegExpMatchArray | null;
    if (/^\s*```/.test(line)) { flush(); code = []; continue; }
    if (!line.trim()) { flush(); continue; }
    if ((m = line.match(/^(#{1,6})\s+(.*)$/))) { flush(); out.push({ k: (['h1', 'h2', 'h3'] as const)[Math.min(3, m[1].length) - 1], text: m[2] }); continue; }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { flush(); out.push({ k: 'hr' }); continue; }
    if ((m = line.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/))) { flush(); const last = out[out.length - 1]; const it = { done: m[1] !== ' ', text: m[2] }; if (last && last.k === 'tasks') last.items.push(it); else out.push({ k: 'tasks', items: [it] }); continue; }
    if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) { flush(); const last = out[out.length - 1]; if (last && last.k === 'ul') last.items.push(m[1]); else out.push({ k: 'ul', items: [m[1]] }); continue; }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { flush(); const last = out[out.length - 1]; if (last && last.k === 'ol') last.items.push(m[1]); else out.push({ k: 'ol', items: [m[1]] }); continue; }
    if ((m = line.match(/^>\s?(.*)$/))) { flush(); const last = out[out.length - 1]; if (last && last.k === 'quote') last.text += `\n${m[1]}`; else out.push({ k: 'quote', text: m[1] }); continue; }
    para.push(line);
  }
  if (code) out.push({ k: 'code', text: code.join('\n') });
  flush();
  return out;
}

/** Trechos de uma linha: texto, negrito, itálico, código e links (alvo, antes de | e #; e o texto mostrado). */
export type Inline = { t: 'text' | 'strong' | 'em' | 'code'; text: string } | { t: 'link'; target: string; text: string };
const INLINE = /(\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|`[^`\n]+`|\[\[[^\]\n]+\]\])/g;
export function inlineOf(text: string): Inline[] {
  const out: Inline[] = []; let last = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0; const s = m[0];
    if (at > last) out.push({ t: 'text', text: text.slice(last, at) });
    if (s.startsWith('[[')) {
      const inner = s.slice(2, -2); const [main, alias] = inner.split('|');
      const target = main.split('#')[0].trim();
      out.push({ t: 'link', target, text: (alias ?? main).trim() || target });
    } else if (s.startsWith('**') || s.startsWith('__')) out.push({ t: 'strong', text: s.slice(2, -2) });
    else if (s.startsWith('`')) out.push({ t: 'code', text: s.slice(1, -1) });
    else out.push({ t: 'em', text: s.slice(1, -1) });
    last = at + s.length;
  }
  if (last < text.length) out.push({ t: 'text', text: text.slice(last) });
  return out;
}
