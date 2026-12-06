/*
 * Memórias (1.1-c): a lista de notas da área Quadro e Memórias — busca sem acento no título, no texto e nas etiquetas,
 * filtro por etiqueta, nota nova, abrir a pasta e, em cada nota, favoritar, renomear, duplicar e excluir.
 */
import { useEffect, useMemo, useState } from 'react';
import { Copy, FileText, FolderOpen, MoreHorizontal, Pencil, Plus, Search, StickyNote, Trash2, X } from 'lucide-react';
import { api, errorText, type NoteEntry } from '../api';
import { toast } from '../store';
import { FavStar } from '../core/FavStar';
import { refreshObjects } from '../core/objects';
import { say } from '../core/status';
import { Menu, confirmDialog, fmtDate, promptDialog } from '../components/ui';
import { allTags, excerpt, searchNotes } from './links';
import { openNote } from './state';
import './memorias.css';

export function NotesList() {
  const [notes, setNotes] = useState<NoteEntry[] | null>(null);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const load = () => api.notesList().then(setNotes, (e) => { setNotes([]); toast(errorText(e), 'error'); });
  useEffect(() => { void load(); }, []);
  const tags = useMemo(() => allTags(notes ?? []), [notes]);
  const shown = useMemo(() => searchNotes(notes ?? [], q, tag).sort((a, b) => b.updatedAt - a.updatedAt), [notes, q, tag]);

  const create = async () => {
    try { const n = await api.notesCreate(); void refreshObjects(); await openNote(n.id); }
    catch (e) { toast(`Não foi possível criar a nota: ${errorText(e)}`, 'error'); }
  };
  const rename = async (n: NoteEntry) => {
    const t = await promptDialog({ title: 'Renomear nota', label: 'Nome', value: n.title, confirmText: 'Renomear' });
    if (!t || t.trim() === n.title) return;
    try {
      const r = await api.notesRename(n.id, t);
      toast(r.updated ? `Nome alterado. Links atualizados em ${r.updated} ${r.updated === 1 ? 'nota' : 'notas'}.` : 'Nome alterado.', 'ok');
      await load(); void refreshObjects();
    } catch (e) { toast(errorText(e), 'error'); }
  };
  const duplicate = async (n: NoteEntry) => {
    try { const r = await api.objectsDuplicate('nota', n.id); toast(`Cópia criada: ${r.title}.`, 'ok'); await load(); void refreshObjects(); }
    catch (e) { toast(`Não foi possível duplicar: ${errorText(e)}`, 'error'); }
  };
  const remove = async (n: NoteEntry) => {
    if (!(await confirmDialog({ title: 'Excluir nota', message: `Excluir “${n.title}”? A nota vai para a Lixeira do COGITO (dá para restaurar em Arquivos → Lixeira). Os links para ela nas outras notas ficam como estão.`, confirmText: 'Excluir nota', danger: true }))) return;
    try { await api.notesDelete(n.id); say(`Excluída: ${n.title}`); await load(); void refreshObjects(); }
    catch (e) { toast(`Não foi possível excluir: ${errorText(e)}`, 'error'); }
  };

  return (
    <div className="notes">
      <div className="home-head">
        <div>
          <h2>Memórias</h2>
          <p className="muted">Notas em Markdown, uma por arquivo na pasta Memorias. Ligue notas com [[Nome da nota]].</p>
        </div>
        <div className="notes-actions">
          <button type="button" className="btn" onClick={() => { void api.notesOpenFolder(); }}><FolderOpen size={15} /> Abrir pasta</button>
          <button type="button" className="btn primary big" onClick={() => { void create(); }}><Plus size={17} /> Nova nota</button>
        </div>
      </div>

      {!!notes?.length && (
        <div className="notes-filter">
          <label className="notes-search">
            <Search size={15} />
            <input value={q} placeholder="Buscar nas notas" aria-label="Buscar nas notas" onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setQ(''); }} />
            {q && <button type="button" className="icon-btn" aria-label="Limpar busca" onClick={() => setQ('')}><X size={14} /></button>}
          </label>
          {!!tags.length && (
            <div className="notes-tags" role="group" aria-label="Filtrar por etiqueta">
              {tags.slice(0, 30).map((t) => (
                <button key={t.tag} type="button" className={`note-tag${tag?.toLowerCase() === t.tag.toLowerCase() ? ' on' : ''}`} aria-pressed={tag?.toLowerCase() === t.tag.toLowerCase()} onClick={() => setTag(tag?.toLowerCase() === t.tag.toLowerCase() ? null : t.tag)}>
                  #{t.tag} <small>{t.count}</small>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {notes && !notes.length && (
        <div className="empty-state home-empty">
          <StickyNote size={40} strokeWidth={1.2} />
          <h3>Nenhuma nota ainda</h3>
          <p>Cada nota é um arquivo .md que você também pode abrir fora do COGITO.</p>
          <button type="button" className="btn primary" onClick={() => { void create(); }}><Plus size={15} /> Nova nota</button>
        </div>
      )}
      {!!notes?.length && !shown.length && <p className="arq-empty">Nenhuma nota com {q ? `“${q}”` : ''}{q && tag ? ' e ' : ''}{tag ? `#${tag}` : ''}.</p>}

      <ul className="arq-list notes-list">
        {shown.map((n) => (
          <li key={n.id} className="arq-row note-row" data-id={n.id}>
            <button type="button" className="note-open" title={`Abrir ${n.title}`} onClick={() => { void openNote(n.id); }}>
              <span className="arq-key" aria-hidden="true"><FileText size={16} /></span>
              <span className="note-main">
                <span className="arq-title">{n.title}</span>
                <span className="note-excerpt">{n.tooBig ? 'Nota grande demais para abrir no COGITO.' : excerpt(n.body) || 'Vazia'}</span>
              </span>
              {!!n.tags.length && <span className="note-row-tags">{n.tags.slice(0, 3).map((t) => <span key={t} className="note-tag small">#{t}</span>)}</span>}
              <span className="arq-when">alterada em {fmtDate(n.updatedAt)}</span>
            </button>
            <FavStar id={n.id} title={n.title} />
            <Menu
              className="icon-btn" title="Opções da nota"
              items={[
                { label: 'Abrir', icon: <FileText size={14} />, onClick: () => { void openNote(n.id); } },
                { label: 'Renomear', icon: <Pencil size={14} />, onClick: () => { void rename(n); } },
                { label: 'Duplicar', icon: <Copy size={14} />, onClick: () => { void duplicate(n); } },
                'sep',
                { label: 'Excluir', icon: <Trash2 size={14} />, danger: true, onClick: () => { void remove(n); } },
              ]}
            ><MoreHorizontal size={16} /></Menu>
          </li>
        ))}
      </ul>
    </div>
  );
}
