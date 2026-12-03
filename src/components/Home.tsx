/*
 * Tela inicial (ADR-017): cabeçalho com o Cogito, navegação em estilo terminal, a constelação dos pilares (Início),
 * a lista de livros (Escrita) ou de campanhas (RPG), e a barra de status com as respostas em forma de prompt.
 */
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { BookOpen, Copy, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, errorText } from '../api';
import { FORMATS, type PageFormat } from '../model';
import { createBook, deleteBook, openBook, refreshBooks, renameBookOnDisk, setHomeTab, toast, useApp, type HomeTab } from '../store';

import { isOpen, pillarsOf, type Pillar } from '../lib/constellation';
import { visibleModules } from '../core/modules';
import { useExtensions } from '../core/useExtensions';
import { loadRpg } from '../rpgBridge';
import { Constellation } from './Constellation';
import { Arquivos } from './Arquivos';
import { Lixeira } from './Lixeira';
import { FavStar } from '../core/FavStar';
import { refreshObjects } from '../core/objects';
import { XmasLights } from './Logo';
import { say } from '../core/status';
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

/** Título da área aberta (no topo do conteúdo, em forma de caminho). */
const CRUMB: Record<HomeTab, string> = {
  inicio: 'Início / Constelação', livros: 'Escrita / Livros', planejador: 'RPG / Campanhas', recentes: 'Arquivos / Recentes', favoritos: 'Arquivos / Favoritos', lixeira: 'Arquivos / Lixeira',
};
/** Área da tela inicial que cada pilar abre (os que ainda não existem não abrem nada). */
const TAB_OF: Partial<Record<Pillar['id'], HomeTab>> = { escrita: 'livros', rpg: 'planejador' };
const lower = (t: string) => t.toLowerCase();

/** Lista de campanhas (extensão RPG): pacote separado, carregado só quando aberta (ADR-016). */
const PlanList = lazy(async () => { await loadRpg(); const m = await import('../planner/PlanList'); return { default: m.PlanList }; });

/** Duplica um livro (com imagens e anexos; sem os backups) e mostra a cópia na lista. */
async function duplicateBook(id: string) {
  try { const r = await api.objectsDuplicate('livro', id); toast(`Cópia criada: ${r.title}.`, 'ok'); await refreshBooks(); void refreshObjects(); }
  catch (e) { toast(`Não foi possível duplicar: ${errorText(e)}`, 'error'); }
}

export function Home() {
  const books = useApp((s) => s.books);
  const loaded = useApp((s) => s.booksLoaded);
  const tab = useApp((s) => s.homeTab);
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
    if (to) { setHomeTab(to); say(`> abrindo ${lower(p.name)}`); } else say(`> erro: ${lower(p.name)} chega na versão ${p.plannedFor}`);
  };
  const navItem = (p: Pillar) => (
    <li key={p.id}>
      <button
        type="button" className={`hub-nav${TAB_OF[p.id] === tab ? ' on' : ''}${isOpen(p) ? '' : ' off'}`} aria-disabled={isOpen(p) ? undefined : true}
        aria-current={TAB_OF[p.id] === tab ? 'page' : undefined} onClick={() => open(p)}
      >
        <span>[{p.key}] {p.short}</span>{p.plannedFor && <small>v{p.plannedFor}</small>}
      </button>
    </li>
  );

  return (
    <div className={`home hub home-${tab}`}>
      <div className="hub-mid">
        <nav className="hub-side" aria-label="Navegação">
          <h3>/ Navegação</h3>
          <ul>
            <li><button type="button" className={`hub-nav${tab === 'inicio' ? ' on' : ''}`} aria-current={tab === 'inicio' ? 'page' : undefined} onClick={() => setHomeTab('inicio')}><span>[~] Início</span></button></li>
            {PILLARS.filter((p) => p.kind !== 'extensao').map(navItem)}
          </ul>
          <h3>/ Extensões</h3>
          <ul>
            {PILLARS.filter((p) => p.kind === 'extensao').map(navItem)}
            {!PILLARS.some((p) => p.kind === 'extensao') && <li className="hub-none">Nenhuma ligada · <button type="button" className="link-btn" onClick={() => setSettings(true)}>Configurações</button></li>}
          </ul>
          <h3>/ Arquivos</h3>
          <ul>
            <li><button type="button" className={`hub-nav${tab === 'recentes' ? ' on' : ''}`} aria-current={tab === 'recentes' ? 'page' : undefined} onClick={() => setHomeTab('recentes')}><span>[@] Recentes</span></button></li>
            <li><button type="button" className={`hub-nav${tab === 'favoritos' ? ' on' : ''}`} aria-current={tab === 'favoritos' ? 'page' : undefined} onClick={() => setHomeTab('favoritos')}><span>[+] Favoritos</span></button></li>
            <li><button type="button" className={`hub-nav${tab === 'lixeira' ? ' on' : ''}`} aria-current={tab === 'lixeira' ? 'page' : undefined} onClick={() => setHomeTab('lixeira')}><span>[x] Lixeira</span></button></li>
          </ul>
          <h3>/ Sistema</h3>
          <ul>
            <li><button type="button" className="hub-nav" onClick={() => setSettings(true)}><span>[=] Configurações</span></button></li>
            <li><button type="button" className="hub-nav" onClick={() => { void api.openDataFolder(); }}><span>[/] Pasta dos dados</span></button></li>
          </ul>
          <div className="hub-local">
            {xmas && <XmasLights segments={3} className="card" />}
            {xmas && <span className="sn-edition">Edição “Pesadelos Antes do Natal”</span>}
            <p>Tudo fica neste computador, sem internet.</p>
            {dataDir && <span className="hub-path" title={dataDir}>{dataDir}</span>}
          </div>
        </nav>
        <main className="hub-main">
          <div className="hub-crumb-row">
            <h1 className="hub-crumb">{CRUMB[tab]}</h1>
            {tab !== 'inicio' && <button type="button" className="hub-btn small" onClick={() => setHomeTab('inicio')}>[~] Voltar ao início</button>}
          </div>
          {tab === 'inicio' ? <Constellation pillars={PILLARS} onOpen={open} onSay={say} /> : (
          <div className="hub-page">
          <div className="home-inner">
          {tab === 'lixeira' ? <Lixeira /> : tab === 'recentes' || tab === 'favoritos' ? <Arquivos mode={tab} /> : tab === 'planejador' ? <Suspense fallback={<div className="lazy-wait">Carregando o RPG…</div>}><PlanList /></Suspense> : (<>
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
              <p>Crie seu primeiro livro de RPG para começar a escrever.</p>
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
