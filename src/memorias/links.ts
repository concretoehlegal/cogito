/*
 * Memórias (1.1-c): links [[…]] entre notas, "citado por", sugestões, etiquetas e busca. Funções puras (testadas em
 * tests/memorias.test.ts). O link vale pelo título, sem acento nem maiúsculas: [[Café]] = [[cafe]]; o que vem depois de
 * | (apelido) ou # (seção) não conta para achar a nota.
 */
import { norm } from '../core/board/model.ts';

export interface NoteLike { id: string; title: string; body: string; tags: string[]; updatedAt?: number }

const LINK = /\[\[([^\]\n]{1,200})\]\]/g;
/** Alvo de um link: antes de | e de #. */
export const targetOf = (inner: string) => inner.split('|')[0].split('#')[0].trim();

/** Títulos citados no texto (sem repetir, na ordem em que aparecem). */
export function targetsIn(body: string): string[] {
  const out: string[] = []; const seen = new Set<string>();
  for (const m of body.matchAll(LINK)) { const t = targetOf(m[1]); const k = norm(t); if (t && !seen.has(k)) { seen.add(k); out.push(t); } }
  return out;
}

export const findNote = <N extends NoteLike>(notes: N[], title: string): N | null => { const t = norm(title); return notes.find((n) => norm(n.title) === t) ?? null; };

/** Notas que citam esta. */
export const backlinksOf = <N extends NoteLike>(notes: N[], note: { id: string; title: string }) => {
  const t = norm(note.title);
  return notes.filter((n) => n.id !== note.id && targetsIn(n.body).some((x) => norm(x) === t));
};

/** Começo do texto, sem símbolos de Markdown, para a lista. */
export function excerpt(body: string, max = 160): string {
  const text = body.replace(/```[\s\S]*?```/g, ' ').split('\n')
    .map((l) => l.replace(/^\s*(#{1,6}|>|[-*]\s+\[[ xX]\]|[-*•]|\d+[.)])\s*/, '').trim())
    .filter((l) => l && !/^(-{3,}|\*{3,})$/.test(l)).join(' ')
    .replace(/\[\[([^\]\n]+)\]\]/g, (_, i: string) => (i.split('|')[1] ?? targetOf(i)).trim())
    .replace(/(\*\*|__|`)/g, '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** Com o cursor logo depois de um [[ ainda aberto: onde ele começa e o que já foi digitado. */
export function linkQuery(text: string, caret: number): { start: number; query: string } | null {
  const before = text.slice(0, caret);
  const at = before.lastIndexOf('[[');
  if (at < 0) return null;
  const query = before.slice(at + 2);
  if (/[\]\n|#]/.test(query) || query.length > 80) return null;
  return { start: at, query };
}

/** Sugestões para um [[: primeiro os títulos que começam com o que foi digitado. */
export function suggest<N extends NoteLike>(notes: N[], query: string, exceptId?: string, max = 8): N[] {
  const q = norm(query);
  return notes.filter((n) => n.id !== exceptId && (!q || norm(n.title).includes(q)))
    .sort((a, b) => Number(norm(b.title).startsWith(q)) - Number(norm(a.title).startsWith(q)) || a.title.localeCompare(b.title, 'pt-BR'))
    .slice(0, max);
}

/** Etiquetas de todas as notas, com quantas notas usam cada uma (as mais usadas primeiro). */
export function allTags(notes: NoteLike[]): { tag: string; count: number }[] {
  const m = new Map<string, { tag: string; count: number }>();
  for (const n of notes) for (const t of n.tags) { const k = t.toLowerCase(); const e = m.get(k); if (e) e.count++; else m.set(k, { tag: t, count: 1 }); }
  return [...m.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'pt-BR'));
}

/** Busca sem acento no título, no texto e nas etiquetas; com etiqueta escolhida, só as notas que a têm. */
export function searchNotes<N extends NoteLike>(notes: N[], q: string, tag?: string | null): N[] {
  const t = norm(q); const g = tag?.toLowerCase();
  return notes.filter((n) => (!g || n.tags.some((x) => x.toLowerCase() === g)) && (!t || [n.title, n.body, ...n.tags].some((x) => norm(x).includes(t))));
}
