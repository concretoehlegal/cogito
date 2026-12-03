/*
 * Arquivos (1.0-e): Recentes e Favoritos — livros e campanhas juntos, tirados do registro de objetos. Um clique abre o
 * documento na aba dele. Campanhas só aparecem com a extensão RPG ligada.
 */
import { useEffect } from 'react';
import { BookOpen, Dices } from 'lucide-react';
import { FavStar } from '../core/FavStar';
import { refreshObjects, useObjects } from '../core/objects';
import { useExtensions } from '../core/useExtensions';
import { activate } from '../docTabs';
import { fmtDate } from './ui';

export type ArquivosMode = 'recentes' | 'favoritos';
const TEXT: Record<ArquivosMode, { title: string; sub: string; empty: string }> = {
  recentes: { title: 'Recentes', sub: 'Livros e campanhas abertos por último neste computador.', empty: 'Nada aberto ainda.' },
  favoritos: { title: 'Favoritos', sub: 'Livros e campanhas marcados com a estrela.', empty: 'Nenhum favorito ainda. Marque com a estrela nos livros e nas campanhas.' },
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
              <span className="arq-key" aria-hidden="true">{e.kind === 'livro' ? <BookOpen size={16} /> : <Dices size={16} />}</span>
              <span className="arq-title">{e.title}</span>
              <span className="arq-kind">{e.kind === 'livro' ? 'Livro' : 'Campanha'}</span>
              <span className="arq-when">{mode === 'recentes' ? `aberto em ${fmtDate(e.openedAt)}` : `alterado em ${fmtDate(e.updatedAt)}`}</span>
            </button>
            <FavStar id={e.id} title={e.title} />
          </li>
        ))}
      </ul>
    </div>
  );
}
