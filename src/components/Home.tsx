/*
 * Tela inicial (ADR-017, ADR-019, ADR-020): o título da área e, conforme a área aberta no balão do alto, a constelação
 * dos pilares (Início, o único lugar em 8 bits), a lista de livros (Escrita), a de campanhas (RPG) ou os Arquivos
 * (Recentes, Favoritos e Lixeira, num seletor em balão).
 */
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { BookOpen, Copy, FolderOpen, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, errorText } from '../api';
import { FORMATS, type PageFormat } from '../model';
import { createBook, deleteBook, openBook, refreshBooks, renameBookOnDisk, setHomeTab, toast, useApp, type HomeTab } from '../store';

import { pillarsOf, type Pillar } from '../lib/constellation';
import { visibleModules } from '../core/modules';
import { useExtensions } from '../core/useExtensions';
import { loadRpg } from '../rpgBridge';
import { loadNotes } from '../notesBridge';
import { loadBoards } from '../boardsBridge';
import { Constellation } from './Constellation';
import { Arquivos } from './Arquivos';
import { Lixeira } from './Lixeira';
import { FavStar } from '../core/FavStar';
import { refreshObjects } from '../core/objects';
import { clearHint, hint, say } from '../core/status';
import { toggleTheme } from '../core/Shell';
import { Settings } from './Settings';
import { IconLibrary } from './icons';
import { xmasOn } from '../lib/season';
import { Menu, Modal, confirmDialog, fmtDate, promptDialog } from './ui';
import './home.css';

function NewBookDialog({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [format, setFormat] = useState<PageFormat>('A4');
  const create = () => { void createBook(title, format); onClose(); };
  return (
    <Modal
      title="Novo livro" onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Cancelar</button><button className="btn primary" onClick={create}>Criar livro</button></>}
    >
      <label className="field"><span>Título</span>
        <input autoFocus value={title} placeholder="Ex.: Crônicas de Valdória — Livro do Jogador" onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') create(); }} />
      </label>
      <div className="field"><span>Formato das páginas</span>
        <div className="format-choice">
          {(Object.keys(FORMATS) as PageFormat[]).map((f) => (
            <button key={f} className={`format-card${format === f ? ' on' : ''}`} onClick={() => setFormat(f)} aria-pressed={format === f}>
              <span className={`format-thumb ${f}`} /><strong>{f}</strong><small>{FORMATS[f].w} × {FORMATS[f].h} mm</small>
            </button>
          ))}
        </div>
        <small>Você pode mudar o formato depois, inclusive página a página.</small>
      </div>
    </Modal>
  );
}

/** Título da área aberta (o mesmo nome do balão do alto). */
const TITLE: Record<HomeTab, string> = {
  inicio: 'Início', livros: 'Escrita', memorias: 'Quadro e Memórias', quadros: 'Quadro e Memórias', planejador: 'RPG', recentes: 'Arquivos', favoritos: 'Arquivos', lixeira: 'Arquivos',
};
/** Seções de Arquivos, no seletor em balão. */
const ARQ: { tab: HomeTab; label: string }[] = [{ tab: 'recentes', label: 'Recentes' }, { tab: 'favoritos', label: 'Favoritos' }, { tab: 'lixeira', label: 'Lixeira' }];
/** Área da tela inicial que cada pilar abre (os que ainda não existem não abrem nada). */
const TAB_OF: Partial<Record<Pillar['id'], HomeTab>> = { escrita: 'livros', quadro: 'memorias', rpg: 'planejador' };

/** Lista de campanhas (extensão RPG): pacote separado, carregado só quando aberta (ADR-016). */
const PlanList = lazy(async () => { await loadRpg(); const m = await import('../planner/PlanList'); return { default: m.PlanList }; });
/** Lista de notas (Memórias, 1.1-c): também num pacote separado. */
const NotesList = lazy(async () => { await loadNotes(); const m = await import('../memorias/NotesList'); return { default: m.NotesList }; });
/** Lista de quadros (1.1-d): idem. */
const BoardsList = lazy(async () => { await loadBoards(); const m = await import('../quadros/BoardsList'); return { default: m.BoardsList }; });
/** Seções de Quadro e Memórias, no seletor em balão. */
const QM: { tab: HomeTab; label: string }[] = [{ tab: 'memorias', label: 'Memórias' }, { tab: 'quadros', label: 'Quadros' }];

/** Duplica um livro (com imagens e anexos; sem os backups) e mostra a cópia na lista. */
async function duplicateBook(id: string) {
  try { const r = await api.objectsDuplicate('livro', id); toast(`Cópia criada: ${r.title}.`, 'ok'); await refreshBooks(); void refreshObjects(); }
  catch (e) { toast(`Não foi possível duplicar: ${errorText(e)}`, 'error'); }
}

export function Home() {
  const books = useApp((s) => s.books);
  const loaded = useApp((s) => s.booksLoaded);
  const tab = useApp((s) => s.homeTab);
  // As dicas da constelação não ficam na barra de status depois de sair da Início.
  useEffect(() => (tab === 'inicio' ? clearHint : undefined), [tab]);
  // Módulos visíveis como planetas: os pilares e as extensões ligadas (ADR-016).
  const ext = useExtensions();
  const PILLARS = useMemo(() => pillarsOf(visibleModules(ext)), [ext]);
  useEffect(() => { if (tab === 'planejador' && !ext.rpg) setHomeTab('inicio'); }, [tab, ext.rpg]);
  const [creating, setCreating] = useState(false);
  const [settings, setSettings] = useState(false);
  const [dataDir, setDataDir] = useState('');
  const xmas = useApp((st) => xmasOn(st.prefs.xmas));
  useEffect(() => { void refreshBooks(); void refreshObjects(); api.info().then((i) => setDataDir(i.dataDir), () => {}); }, []);
  // O Planejador usa o tema noir de Cair da Noite.
  useEffect(() => {
    document.documentElement.classList.toggle('noir', tab === 'planejador');
    return () => document.documentElement.classList.remove('noir');
  }, [tab]);
  // [T] troca o tema na Início, quando nada está sendo digitado.
  useEffect(() => {
    if (tab !== 'inicio') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== 't' && e.key !== 'T') || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('input, textarea, select, [contenteditable="true"], .modal')) return;
      toggleTheme();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab]);

  const open = (p: Pillar) => {
    const to = TAB_OF[p.id];
    if (to) { setHomeTab(to); say(`Abrindo ${p.name}`); } else say(`${p.name} chega na versão ${p.plannedFor}`);
  };
  return (
    <div className={`home hub home-${tab}`}>
      <div className="hub-mid">
        <main className="hub-main">
          <div className="hub-crumb-row">
            <div>
              <h1 className="hub-crumb">{TITLE[tab]}</h1>
              {tab === 'inicio' && (
                <p className="hub-sub">
                  Tudo fica neste computador, sem internet.
                  {!PILLARS.some((p) => p.kind === 'extensao') && <span className="hub-none"> Extensões: nenhuma ligada · <button type="button" className="link-btn" onClick={() => setSettings(true)}>Configurações</button></span>}
                </p>
              )}
            </div>
            {tab === 'inicio' && <button type="button" className="btn" title={dataDir} onClick={() => { void api.openDataFolder(); }}><FolderOpen size={15} /> Pasta dos dados</button>}
            {(tab === 'memorias' || tab === 'quadros') && (
              <nav className="hub-seg" aria-label="Seções de Quadro e Memórias">
                {QM.map((x) => <button key={x.tab} type="button" data-tab={x.tab} className={tab === x.tab ? 'on' : undefined} aria-current={tab === x.tab ? 'page' : undefined} onClick={() => setHomeTab(x.tab)}>{x.label}</button>)}
              </nav>
            )}
            {(tab === 'recentes' || tab === 'favoritos' || tab === 'lixeira') && (
              <nav className="hub-seg" aria-label="Seções de Arquivos">
                {ARQ.map((x) => <button key={x.tab} type="button" data-tab={x.tab} className={tab === x.tab ? 'on' : undefined} aria-current={tab === x.tab ? 'page' : undefined} onClick={() => setHomeTab(x.tab)}>{x.label}</button>)}
              </nav>
            )}
          </div>
          {tab === 'inicio' ? <Constellation pillars={PILLARS} onOpen={open} onSay={hint} xmas={xmas} /> : (
          <div className="hub-page">
          <div className="home-inner">
          {tab === 'lixeira' ? <Lixeira /> : tab === 'recentes' || tab === 'favoritos' ? <Arquivos mode={tab} /> : tab === 'memorias' ? <Suspense fallback={<div className="lazy-wait">Carregando as Memórias…</div>}><NotesList /></Suspense> : tab === 'quadros' ? <Suspense fallback={<div className="lazy-wait">Carregando os Quadros…</div>}><BoardsList /></Suspense> : tab === 'planejador' ? <Suspense fallback={<div className="lazy-wait">Carregando o RPG…</div>}><PlanList /></Suspense> : (<>
          <div className="home-head">
            <div>
              <h2>Meus livros</h2>
              <p className="muted">Tudo fica guardado neste computador, sem internet.</p>
            </div>
            <button className="btn primary big" onClick={() => setCreating(true)}><Plus size={17} /> Novo livro</button>
          </div>

          {loaded && !books.length && (
            <div className="empty-state home-empty">
              <BookOpen size={40} strokeWidth={1.2} />
              <h3>Nenhum livro ainda</h3>
              <p>Crie seu primeiro livro para começar a escrever.</p>
              <button className="btn primary" onClick={() => setCreating(true)}><Plus size={15} /> Novo livro</button>
            </div>
          )}

          <div className="book-grid">
            {books.map((b) => (
              <div key={b.id} className="book-card" role="button" tabIndex={0} onClick={() => { void openBook(b.id); }} onKeyDown={(e) => { if (e.key === 'Enter') void openBook(b.id); }}>
                <div className="book-cover"><IconLibrary size={40} /></div>
                <span className="book-fav"><FavStar id={b.id} title={b.title} /></span>
                <div className="book-info">
                  <strong title={b.title}>{b.title}</strong>
                  <span className="muted">{b.pageCount} página(s) · {b.chapterCount} capítulo(s) · {b.format}</span>
                  <span className="muted">Alterado em {fmtDate(b.updatedAt)}</span>
                </div>
                <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                  <Menu
                    className="icon-btn" title="Opções do livro"
                    items={[
                      { label: 'Abrir', icon: <BookOpen size={14} />, onClick: () => { void openBook(b.id); } },
                      { label: 'Renomear', icon: <Pencil size={14} />, onClick: async () => { const t = await promptDialog({ title: 'Renomear livro', label: 'Título', value: b.title, confirmText: 'Renomear' }); if (t) await renameBookOnDisk(b.id, t); } },
                      { label: 'Duplicar', icon: <Copy size={14} />, onClick: () => { void duplicateBook(b.id); } },
                      'sep',
                      { label: 'Excluir', icon: <Trash2 size={14} />, danger: true, onClick: async () => { if (await confirmDialog({ title: 'Excluir livro', message: `Excluir “${b.title}” com todas as páginas, imagens e anexos? O livro vai para a Lixeira do COGITO (dá para restaurar em Arquivos → Lixeira).`, confirmText: 'Excluir livro', danger: true })) await deleteBook(b.id); } },
                    ]}
                  ><MoreHorizontal size={16} /></Menu>
                </span>
              </div>
            ))}
          </div>

          </>)}
          </div>
          </div>
          )}
        </main>
      </div>
      {creating && <NewBookDialog onClose={() => setCreating(false)} />}
      {settings && <Settings onClose={() => setSettings(false)} />}
    </div>
  );
}
