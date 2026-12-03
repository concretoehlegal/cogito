/* Estrela de favorito (1.0-e): a mesma em livros, campanhas e nas listas de Arquivos. */
import { Star } from 'lucide-react';
import { isFavorite, setFavorite, useObjects } from './objects';

export function FavStar({ id, title }: { id: string; title: string }) {
  const on = useObjects((s) => isFavorite(s.items, id));
  return (
    <button
      type="button" className={`fav-star${on ? ' on' : ''}`} aria-pressed={on}
      aria-label={on ? `Tirar ${title} dos favoritos` : `Marcar ${title} como favorito`} title={on ? 'Tirar dos favoritos' : 'Marcar como favorito'}
      onClick={(e) => { e.stopPropagation(); void setFavorite(id, !on); }} onKeyDown={(e) => e.stopPropagation()}
    >
      <Star size={15} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}
