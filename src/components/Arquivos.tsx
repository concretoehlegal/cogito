/*
 * Arquivos (1.0-e): Recentes e Favoritos — livros, notas, quadros e campanhas juntos, tirados do registro de objetos. Um clique abre o
 * documento na aba dele. Campanhas só aparecem com a extensão RPG ligada.
 */
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { BookOpen, Dices, FileText, LayoutGrid } from 'lucide-react';
import type { ObjectKind } from '../api';
import { FavStar } from '../core/FavStar';
import { refreshObjects, useObjects } from '../core/objects';
import { useExtensions } from '../core/useExtensions';
import { activate } from '../docTabs';
import { fmtDate } from './ui';

export type ArquivosMode = 'recentes' | 'favoritos';
/** Ícone e nome de cada tipo de objeto (também na Lixeira). */
export const KIND_ICON: Record<ObjectKind, ReactNode> = { livro: <BookOpen size={16} />, nota: <FileText size={16} />, quadro: <LayoutGrid size={16} />, campanha: <Dices size={16} /> };
export const KIND_LABEL: Record<ObjectKind, string> = { livro: 'Livro', nota: 'Nota', quadro: 'Quadro', campanha: 'Campanha' };
const TEXT: Record<ArquivosMode, { title: string; sub: string; empty: string }> = {
  recentes: { title: 'Recentes', sub: 'Livros, notas, quadros e campanhas abertos por último neste computador.', empty: 'Nada aberto ainda.' },
  favoritos: { title: 'Favoritos', sub: 'Livros, notas, quadros e campanhas marcados com a estrela.', empty: 'Nenhum favorito ainda. Marque com a estrela nos livros, nas notas, nos quadros e nas campanhas.' },
};

export function Arquivos({ mode }: { mode: ArquivosMode }) {
  const items = useObjects((s) => s.items); const loaded = useObjects((s) => s.loaded);
  const ext = useExtensions();
  useEffect(() => { void refreshObjects(); }, []);
  const list = items
    .filter((e) => e.kind !== 'campanha' || ext.rpg)
    .filter((e) => (mode === 'recentes' ? e.openedAt > 0 : e.favorite))
    .sort((a, b) => (mode === 'recentes' ? b.openedAt - a.openedAt : a.title.localeCompare(b.title, 'pt-BR')))
    .slice(0, mode === 'recentes' ? 30 : undefined);
  const t = TEXT[mode];
  return (
    <div className={`arq arq-${mode}`}>
      <div className="home-head"><div><h2>{t.title}</h2><p className="muted">{t.sub}</p></div></div>
      {loaded && !list.length && <p className="arq-empty">{t.empty}</p>}
      <ul className="arq-list">
        {list.map((e) => (
          <li key={e.id} className="arq-row" data-kind={e.kind}>
            <button type="button" className="arq-open" onClick={() => { void activate({ kind: e.kind, id: e.id }); }} title={`Abrir ${e.title}`}>
              <span className="arq-key" aria-hidden="true">{KIND_ICON[e.kind]}</span>
              <span className="arq-title">{e.title}</span>
              <span className="arq-kind">{KIND_LABEL[e.kind]}</span>
              <span className="arq-when">{mode === 'recentes' ? `aberto em ${fmtDate(e.openedAt)}` : `alterado em ${fmtDate(e.updatedAt)}`}</span>
            </button>
            <FavStar id={e.id} title={e.title} />
          </li>
        ))}
      </ul>
    </div>
  );
}
