/*
 * Quadros (1.1-d): a lista de quadros livres da área Quadro e Memórias — quadro novo e, em cada um, favoritar,
 * renomear, duplicar e excluir (vai para a Lixeira do COGITO).
 */
import { useEffect, useState } from 'react';
import { Copy, LayoutGrid, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, errorText, type QuadroMeta } from '../api';
import { toast } from '../store';
import { FavStar } from '../core/FavStar';
import { refreshObjects } from '../core/objects';
import { say } from '../core/status';
import { Menu, confirmDialog, fmtDate, promptDialog } from '../components/ui';
import { openBoard } from './state';
import './quadros.css';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function BoardsList() {
  const [boards, setBoards] = useState<QuadroMeta[] | null>(null);
  const load = () => api.boardsList().then(setBoards, (e) => { setBoards([]); toast(errorText(e), 'error'); });
  useEffect(() => { void load(); }, []);

  const create = async () => {
    try { const b = await api.boardsCreate(); void refreshObjects(); await openBoard(b.id); }
    catch (e) { toast(`Não foi possível criar o quadro: ${errorText(e)}`, 'error'); }
  };
  const rename = async (b: QuadroMeta) => {
    const t = await promptDialog({ title: 'Renomear quadro', label: 'Nome', value: b.name, confirmText: 'Renomear' });
    if (!t || t.trim() === b.name) return;
    try { await api.boardsRename(b.id, t); toast('Nome alterado.', 'ok'); await load(); void refreshObjects(); }
    catch (e) { toast(errorText(e), 'error'); }
  };
  const duplicate = async (b: QuadroMeta) => {
    try { const r = await api.objectsDuplicate('quadro', b.id); toast(`Cópia criada: ${r.title}.`, 'ok'); await load(); void refreshObjects(); }
    catch (e) { toast(`Não foi possível duplicar: ${errorText(e)}`, 'error'); }
  };
  const remove = async (b: QuadroMeta) => {
    if (!(await confirmDialog({ title: 'Excluir quadro', message: `Excluir “${b.name}”? O quadro vai para a Lixeira do COGITO (dá para restaurar em Arquivos → Lixeira). As notas que estão nele continuam nas Memórias.`, confirmText: 'Excluir quadro', danger: true }))) return;
    try { await api.boardsDelete(b.id); say(`Excluído: ${b.name}`); await load(); void refreshObjects(); }
    catch (e) { toast(`Não foi possível excluir: ${errorText(e)}`, 'error'); }
  };

  return (
    <div className="boards">
      <div className="home-head">
        <div>
          <h2>Quadros</h2>
          <p className="muted">Quadros livres com cartões, notas das Memórias, imagens, molduras e setas.</p>
        </div>
        <button type="button" className="btn primary big" onClick={() => { void create(); }}><Plus size={17} /> Novo quadro</button>
      </div>

      {boards && !boards.length && (
        <div className="empty-state home-empty">
          <LayoutGrid size={40} strokeWidth={1.2} />
          <h3>Nenhum quadro ainda</h3>
          <p>Espalhe ideias em cartões, traga notas das Memórias e ligue tudo com setas.</p>
          <button type="button" className="btn primary" onClick={() => { void create(); }}><Plus size={15} /> Novo quadro</button>
        </div>
      )}

      <ul className="arq-list boards-list">
        {(boards ?? []).map((b) => (
          <li key={b.id} className="arq-row board-row" data-id={b.id}>
            <button type="button" className="arq-open" title={`Abrir ${b.name}`} onClick={() => { void openBoard(b.id); }}>
              <span className="arq-key" aria-hidden="true"><LayoutGrid size={16} /></span>
              <span className="arq-title">{b.name}</span>
              <span className="arq-kind">{b.nodes ? `${plural(b.nodes, 'peça', 'peças')}${b.notes ? ` · ${plural(b.notes, 'nota', 'notas')}` : ''}` : 'Vazio'}</span>
              <span className="arq-when">alterado em {fmtDate(b.updatedAt)}</span>
            </button>
            <FavStar id={b.id} title={b.name} />
            <Menu
              className="icon-btn" title="Opções do quadro"
              items={[
                { label: 'Abrir', icon: <LayoutGrid size={14} />, onClick: () => { void openBoard(b.id); } },
                { label: 'Renomear', icon: <Pencil size={14} />, onClick: () => { void rename(b); } },
                { label: 'Duplicar', icon: <Copy size={14} />, onClick: () => { void duplicate(b); } },
                'sep',
                { label: 'Excluir', icon: <Trash2 size={14} />, danger: true, onClick: () => { void remove(b); } },
              ]}
            ><MoreHorizontal size={16} /></Menu>
          </li>
        ))}
      </ul>
    </div>
  );
}
