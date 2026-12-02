/*
 * Tela inicial (ADR-017): cabeçalho com o Cogito, navegação em estilo terminal, a constelação dos pilares (Início),
 * a lista de livros (Escrita) ou de campanhas (RPG), e a barra de status com as respostas em forma de prompt.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../api';
import { FORMATS, type PageFormat } from '../model';
import { createBook, deleteBook, openBook, refreshBooks, renameBookOnDisk, setHomeTab, setTheme, useApp, type HomeTab } from '../store';
import { PlanList } from '../planner/PlanList';
import { PILLARS, isOpen, type Pillar } from '../lib/constellation';
import { Cogito } from './Cogito';
import { Constellation } from './Constellation';
import { TitleStrip, XmasLights } from './Logo';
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
const CRUMB: Record<HomeTab, string> = { inicio: 'Início / Constelação', livros: 'Escrita / Livros', planejador: 'RPG / Campanhas' };
/** Área da tela inicial que cada pilar abre (os que ainda não existem não abrem nada). */
const TAB_OF: Partial<Record<Pillar['id'], HomeTab>> = { escrita: 'livros', rpg: 'planejador' };
const lower = (t: string) => t.toLowerCase();

/** Resposta na barra de status, escrita letra por letra como num terminal (de uma vez com "reduzir movimento"). */
function useTalk(first: string) {
  const [text, setText] = useState(first);
  const timer = useRef(0);
  useEffect(() => () => window.clearInterval(timer.current), []);
  const talk = useCallback((t: string) => {
    window.clearInterval(timer.current);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setText(t); return; }
    let i = 0; setText('');
    timer.current = window.setInterval(() => { i++; setText(t.slice(0, i)); if (i >= t.length) window.clearInterval(timer.current); }, 14);
  }, []);
  return [text, talk] as const;
}

export function Home() {
  const books = useApp((s) => s.books);
  const loaded = useApp((s) => s.booksLoaded);
  const tab = useApp((s) => s.homeTab);
  const theme = useApp((s) => s.theme);
  const [creating, setCreating] = useState(false);
  const [settings, setSettings] = useState(false);
  const [info, setInfo] = useState({ dataDir: '', version: '' });
  const [say, talk] = useTalk('> pronto. passe o mouse sobre um planeta');
  const xmas = useApp((st) => xmasOn(st.prefs.xmas));
  useEffect(() => { void refreshBooks(); api.info().then((i) => setInfo({ dataDir: i.dataDir, version: i.version }), () => {}); }, []);
  // O Planejador usa o tema noir de Cair da Noite.
  useEffect(() => {
    document.documentElement.classList.toggle('noir', tab === 'planejador');
    return () => document.documentElement.classList.remove('noir');
  }, [tab]);
  const toggleTheme = useCallback(() => setTheme(useApp.getState().theme === 'dark' ? 'light' : 'dark'), []);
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
  }, [tab, toggleTheme]);

  const open = (p: Pillar) => {
    const to = TAB_OF[p.id];
    if (to) { setHomeTab(to); talk(`> abrindo ${lower(p.name)}`); } else talk(`> erro: ${lower(p.name)} chega na versão ${p.version}`);
  };
  const navItem = (p: Pillar) => (
    <li key={p.id}>
      <button
        type="button" className={`hub-nav${TAB_OF[p.id] === tab ? ' on' : ''}${isOpen(p) ? '' : ' off'}`} aria-disabled={isOpen(p) ? undefined : true}
        aria-current={TAB_OF[p.id] === tab ? 'page' : undefined} onClick={() => open(p)}
      >
        <span>[{p.key}] {p.short}</span>{p.version && <small>v{p.version}</small>}
      </button>
    </li>
  );

  return (
    <div className={`home hub home-${tab}`}>
      <TitleStrip />
      <header className="hub-top">
        <span className="hub-logo"><Cogito logo scale={2} /></span>
        <div className="hub-brand"><b>COGITO</b><span>Área de trabalho local</span></div>
        <span className="grow" />
        {info.version && <span className="hub-ver">V.{info.version}</span>}
        <button type="button" className="hub-btn" onClick={toggleTheme}>[T] Tema: {theme === 'dark' ? 'escuro' : 'claro'}</button>
      </header>
      <div className="hub-mid">
        <nav className="hub-side" aria-label="Navegação">
          <h3>/ Navegação</h3>
          <ul>
            <li><button type="button" className={`hub-nav${tab === 'inicio' ? ' on' : ''}`} aria-current={tab === 'inicio' ? 'page' : undefined} onClick={() => setHomeTab('inicio')}><span>[~] Início</span></button></li>
            {PILLARS.filter((p) => !p.ext).map(navItem)}
          </ul>
          <h3>/ Extensões</h3>
          <ul>{PILLARS.filter((p) => p.ext).map(navItem)}</ul>
          <h3>/ Sistema</h3>
          <ul>
            <li><button type="button" className="hub-nav" onClick={() => setSettings(true)}><span>[=] Configurações</span></button></li>
            <li><button type="button" className="hub-nav" onClick={() => { void api.openDataFolder(); }}><span>[/] Pasta dos dados</span></button></li>
          </ul>
          <div className="hub-local">
            {xmas && <XmasLights segments={3} className="card" />}
            {xmas && <span className="sn-edition">Edição “Pesadelos Antes do Natal”</span>}
            <p>Tudo fica neste computador, sem internet.</p>
            {info.dataDir && <span className="hub-path" title={info.dataDir}>{info.dataDir}</span>}
          </div>
        </nav>
        <main className="hub-main">
          <div className="hub-crumb-row">
            <h1 className="hub-crumb">{CRUMB[tab]}</h1>
            {tab !== 'inicio' && <button type="button" className="hub-btn small" onClick={() => setHomeTab('inicio')}>[~] Voltar ao início</button>}
          </div>
          {tab === 'inicio' ? <Constellation onOpen={open} onSay={talk} /> : (
          <div className="hub-page">
          <div className="home-inner">
          {tab === 'planejador' ? <PlanList /> : (<>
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
                      'sep',
                      { label: 'Excluir', icon: <Trash2 size={14} />, danger: true, onClick: async () => { if (await confirmDialog({ title: 'Excluir livro', message: `Excluir “${b.title}” com todas as páginas, imagens e anexos? O livro vai para a lixeira do computador.`, confirmText: 'Excluir livro', danger: true })) await deleteBook(b.id); } },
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
      <footer className="hub-status">
        <span className="hub-sys">▪ Sistema local / offline</span>
        <span className="hub-say" aria-live="polite">{say}</span>
      </footer>
      {creating && <NewBookDialog onClose={() => setCreating(false)} />}
      {settings && <Settings onClose={() => setSettings(false)} />}
    </div>
  );
}
