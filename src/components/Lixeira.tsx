/*
 * Lixeira do COGITO (1.0-e): livros e campanhas excluídos. Restaurar devolve ao lugar com o mesmo id; esvaziar manda
 * tudo para a lixeira do sistema (com confirmação). Nada sai daqui sozinho.
 */
import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Dices, RotateCcw, Trash2 } from 'lucide-react';
import { api, errorText, type TrashItem } from '../api';
import { refreshObjects } from '../core/objects';
import { say } from '../core/status';
import { refreshBooks, toast } from '../store';
import { confirmDialog, fmtDate } from './ui';

export function Lixeira() {
  const [items, setItems] = useState<TrashItem[] | null>(null);
  const load = useCallback(() => api.trashList().then(setItems, (e) => { setItems([]); toast(errorText(e), 'error'); }), []);
  useEffect(() => { void load(); }, [load]);

  const restore = async (it: TrashItem) => {
    try {
      const r = await api.trashRestore(it.entry);
      toast(`${r.kind === 'livro' ? 'Livro' : 'Campanha'} restaurado: ${r.title}.`, 'ok');
      say(`> restaurado: ${r.title.toLowerCase()}`);
      await Promise.all([load(), refreshBooks(), refreshObjects()]);
    } catch (e) { toast(errorText(e), 'error'); }
  };
  const empty = async () => {
    if (!items?.length) return;
    const ok = await confirmDialog({
      title: 'Esvaziar a lixeira',
      message: `${items.length === 1 ? 'O item vai' : `Os ${items.length} itens vão`} para a lixeira do sistema. Depois disso, só dá para recuperar por lá.`,
      confirmText: 'Esvaziar', danger: true,
    });
    if (!ok) return;
    try { const n = await api.trashEmpty(); toast(`${n} ${n === 1 ? 'item foi' : 'itens foram'} para a lixeira do sistema.`, 'ok'); }
    catch (e) { toast(`Não foi possível esvaziar: ${errorText(e)}`, 'error'); }
    await load();
  };

  return (
    <div className="arq arq-lixeira">
      <div className="home-head">
        <div><h2>Lixeira</h2><p className="muted">Livros e campanhas excluídos. Ficam aqui até você restaurar ou esvaziar.</p></div>
        {!!items?.length && <button type="button" className="btn danger" onClick={() => { void empty(); }}><Trash2 size={15} /> Esvaziar lixeira</button>}
      </div>
      {items && !items.length && <p className="arq-empty">A lixeira está vazia.</p>}
      <ul className="arq-list">
        {(items ?? []).map((it) => (
          <li key={it.entry} className="arq-row" data-kind={it.kind}>
            <div className="arq-open arq-static">
              <span className="arq-key" aria-hidden="true">{it.kind === 'livro' ? <BookOpen size={16} /> : <Dices size={16} />}</span>
              <span className="arq-title">{it.title}</span>
              <span className="arq-kind">{it.kind === 'livro' ? 'Livro' : 'Campanha'}</span>
              <span className="arq-when">excluído em {fmtDate(it.trashedAt)}</span>
            </div>
            <button type="button" className="btn small arq-restore" onClick={() => { void restore(it); }}><RotateCcw size={14} /> Restaurar</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
