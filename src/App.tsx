import { Suspense, lazy, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Dices, FileText, Folder, House, Image as ImageIcon, Info, LayoutGrid, Loader2, PenLine, SlidersHorizontal, Wallet, X, XCircle } from 'lucide-react';
import { api, formatBytes } from './api';
import { Home } from './components/Home';
import { flushPlan, loadRpg, useRpgDoc } from './rpgBridge';
import { flushNote, loadNotes, setNoteConflictHandler, useNoteDoc } from './notesBridge';
import { flushBoard, loadBoards, setBoardDocOpener, useBoardDoc } from './boardsBridge';

// A tela do Escritor (pilar Escrita: editor TipTap, exportação PDF e DOCX) também fica num pacote à parte, carregado ao
// abrir um livro (ADR-016, "Escrita como módulo").
const EditorScreen = lazy(() => import('./components/EditorScreen').then((m) => ({ default: m.EditorScreen })));

// O Planejador (extensão RPG) fica num pacote separado, carregado só ao abrir uma campanha (ADR-016).
const PlanScreen = lazy(async () => { await loadRpg(); const m = await import('./planner/PlanScreen'); return { default: m.PlanScreen }; });

// As Memórias (pilar Quadro e Memórias, 1.1-c) também ficam num pacote à parte, carregado ao abrir uma nota.
const NoteScreen = lazy(async () => { await loadNotes(); const m = await import('./memorias/NoteScreen'); return { default: m.NoteScreen }; });
// Os Quadros (1.1-d), idem: carregados ao abrir um quadro.
const BoardScreen = lazy(async () => { await loadBoards(); const m = await import('./quadros/BoardScreen'); return { default: m.BoardScreen }; });

/** Gravação da nota, quadro ou campanha aberta, na barra de status. */
function SaveBadge({ save, at, className = '' }: { save: 'saved' | 'pending' | 'saving' | 'error'; at: number; className?: string }) {
  const text = save === 'saving' ? 'Salvando…' : save === 'pending' ? 'Alterações pendentes' : save === 'error' ? 'Erro ao salvar' : `Salvo · ${new Date(at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  return <span className={`plan-save ${className} ${save}`}>{text}</span>;
}
function NoteSaveBadge() { return <SaveBadge save={useNoteDoc((s) => s.save)} at={useNoteDoc((s) => s.savedAt)} className="note-save" />; }
function BoardSaveBadge() { return <SaveBadge save={useBoardDoc((s) => s.save)} at={useBoardDoc((s) => s.savedAt)} className="board-save" />; }
function RpgSaveBadge() { return <SaveBadge save={useRpgDoc((s) => s.save)} at={useRpgDoc((s) => s.savedAt)} />; }
import { activate, activeDoc, closeKind, closeTab, cycle, goArea, goHome, syncBooks, syncKind, trackOpen, useDocTabs } from './docTabs';
import { Shell, type NavItem, type ShellTab } from './core/Shell';
import { say } from './core/status';
import { visibleModules, type ModuleId } from './core/modules';
import { useExtensions } from './core/useExtensions';
import { touchObject, useObjects } from './core/objects';
import { Settings } from './components/Settings';
import { StatusSave } from './components/SaveIndicator';
import './game/game.css';
import { DialogHost, confirmDialog } from './components/ui';
import { loadUserFonts } from './lib/fonts';
import { playClick } from './lib/sound';
import { dismissToast, saveNow, setBusy, setPrefs, toast, useApp } from './store';
import { flushSettings } from './core/settings';

function Toasts() {
  const toasts = useApp((s) => s.toasts);
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`} role={t.kind === 'error' ? 'alert' : 'status'}>
          {t.kind === 'error' ? <XCircle size={16} /> : t.kind === 'ok' ? <CheckCircle2 size={16} /> : <Info size={16} />}
          <span>{t.text}</span>
          {t.action && <button className="link-btn" onClick={() => { t.action!.run(); dismissToast(t.id); }}>{t.action.label}</button>}
          <button className="icon-btn" aria-label="Dispensar" onClick={() => dismissToast(t.id)}><X size={14} /></button>
        </div>
      ))}
    </div>
  );
}

export function App() {
  const screen = useApp((s) => s.screen);
  const busy = useApp((s) => s.busy);
  const theme = useApp((s) => s.theme);

  const homeTab = useApp((s) => s.homeTab);
  // Módulo ativo na janela: o RPG (Planejador) tem destaque próprio (tokens em src/design/tokens.css).
  useEffect(() => {
    const rpg = screen === 'plano' || (screen === 'home' && homeTab === 'planejador');
    if (rpg) document.documentElement.dataset.module = 'rpg'; else delete document.documentElement.dataset.module;
  }, [screen, homeTab]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    void api.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    void loadUserFonts();
    const { spell, uiScale } = useApp.getState().prefs;
    void api.setSpellcheck(spell);
    if (uiScale !== 1) void api.setUiScale(uiScale);
    // Som discreto ao acionar botões, menus e itens das listas (os dados têm som próprio).
    const onPress = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const el = (e.target as Element | null)?.closest?.('button, [role="button"], [role="menuitem"], [role="option"], select, summary, .tree-row, label.check, input[type="checkbox"], input[type="radio"]');
      if (!el || el.closest('[data-silent]') || (el as HTMLButtonElement).disabled) return;
      playClick(el.matches('.tool-btn, .icon-btn, .row-menu, .twisty') ? 'soft' : 'tap');
    };
    window.addEventListener('pointerdown', onPress, true);
    return () => window.removeEventListener('pointerdown', onPress, true);
  }, []);

  useEffect(() => {
    // Ao fechar a janela: grava o que estiver pendente antes de sair.
    api.onBeforeClose(async () => {
      await flushPlan().catch(() => {});
      await flushNote().catch(() => {});
      await flushBoard().catch(() => {});
      await flushSettings();
      const ok = await saveNow();
      if (ok || await confirmDialog({ title: 'O livro não pôde ser salvo', message: 'Há alterações que não foram gravadas. Fechar agora pode perder as últimas mudanças.', confirmText: 'Fechar sem salvar', danger: true })) {
        void api.readyToClose();
      }
    });
    // Rede de segurança: se a janela perder o foco, grava imediatamente.
    const onBlur = () => { void saveNow(); };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, []);

  // Cópia de segurança antes da 1.0 (ADR-004): na primeira abertura desta versão, copia a pasta de dados inteira. Se
  // demorar, a tela fica ocupada para ninguém editar no meio da cópia.
  useEffect(() => {
    const wait = window.setTimeout(() => setBusy('Fazendo uma cópia de segurança dos seus arquivos antes da 1.0…'), 300);
    api.backupRun10().then((r) => {
      if (!r.fresh) return;
      if (r.state === 'feita' && r.dest) {
        const dest = r.dest;
        toast(`Cópia de segurança antes da 1.0: ${r.files} arquivo(s), ${formatBytes(r.bytes ?? 0)}, em ${dest}. Pode apagá-la quando quiser.`, 'ok', { label: 'Mostrar na pasta', run: () => { void api.showInFolder(dest); } });
      } else if (r.state === 'sem-espaco') {
        toast(`Não há espaço para a cópia de segurança antes da 1.0 (precisa de ${formatBytes(r.need ?? 0)}, há ${formatBytes(r.free ?? 0)}). Libere espaço: o COGITO tenta de novo na próxima abertura.`, 'error');
      } else if (r.state === 'falhou') {
        toast(`A cópia de segurança antes da 1.0 não deu certo (${r.motivo}). O COGITO tenta de novo na próxima abertura.`, 'error');
      }
    }, () => {}).finally(() => { window.clearTimeout(wait); setBusy(null); });
  }, []);

  // Extensão RPG (ADR-016): na primeira abertura, liga se já houver campanhas; desligada, as abas de campanha fecham.
  const ext = useExtensions();
  useEffect(() => {
    if (useApp.getState().prefs.rpg !== undefined) return;
    api.planList().then((plans) => { if (useApp.getState().prefs.rpg === undefined) setPrefs({ rpg: plans.length > 0 }); }, () => {});
  }, []);
  useEffect(() => { if (!ext.rpg) void closeKind('campanha'); }, [ext.rpg]);

  // Abas da shell (ADR-018, ADR-020): os documentos abertos, na coluna da esquerda. Só o da aba ativa fica carregado (src/docTabs.ts).
  const bookId = useApp((s) => s.book?.id); const bookTitle = useApp((s) => s.book?.title);
  const planId = useRpgDoc((s) => s.id ?? undefined); const planName = useRpgDoc((s) => s.name);
  const noteId = useNoteDoc((s) => s.id ?? undefined); const noteTitle = useNoteDoc((s) => s.title);
  const boardId = useBoardDoc((s) => s.id ?? undefined); const boardName = useBoardDoc((s) => s.name);
  const objects = useObjects((s) => s.items); const objectsLoaded = useObjects((s) => s.loaded);
  const books = useApp((s) => s.books); const booksLoaded = useApp((s) => s.booksLoaded);
  const docTabs = useDocTabs((s) => s.tabs);
  useEffect(() => { if (screen === 'editor' && bookId && bookTitle !== undefined) trackOpen({ kind: 'livro', id: bookId, title: bookTitle }); }, [screen, bookId, bookTitle]);
  useEffect(() => { if (screen === 'plano' && planId && planName !== undefined) trackOpen({ kind: 'campanha', id: planId, title: planName }); }, [screen, planId, planName]);
  useEffect(() => { if (screen === 'nota' && noteId && noteTitle) trackOpen({ kind: 'nota', id: noteId, title: noteTitle }); }, [screen, noteId, noteTitle]);
  useEffect(() => { if (screen === 'quadro' && boardId && boardName) trackOpen({ kind: 'quadro', id: boardId, title: boardName }); }, [screen, boardId, boardName]);
  useEffect(() => { if (booksLoaded) syncBooks(books); }, [books, booksLoaded]);
  useEffect(() => { if (objectsLoaded) { syncKind('nota', objects.filter((o) => o.kind === 'nota')); syncKind('quadro', objects.filter((o) => o.kind === 'quadro')); } }, [objects, objectsLoaded]);
  // Nota que deu conflito ao gravar: o aviso oferece abrir a nota de conflito na aba dela. Um quadro abre notas assim também.
  useEffect(() => { setNoteConflictHandler((c) => { void activate({ kind: 'nota', id: c.id }); }); setBoardDocOpener((d) => { void activate(d); }); }, []);
  // Recentes (1.0-e): cada documento que abre numa aba fica registrado.
  useEffect(() => { if (screen === 'editor' && bookId) touchObject(bookId); }, [screen, bookId]);
  useEffect(() => { if (screen === 'plano' && planId) touchObject(planId); }, [screen, planId]);
  useEffect(() => { if (screen === 'nota' && noteId) touchObject(noteId); }, [screen, noteId]);
  useEffect(() => { if (screen === 'quadro' && boardId) touchObject(boardId); }, [screen, boardId]);
  // Ctrl+Tab / Ctrl+Shift+Tab trocam de aba; Ctrl+W fecha a aba do documento ativo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (e.key === 'Tab') { e.preventDefault(); void cycle(e.shiftKey ? -1 : 1); return; }
      if (e.key.toLowerCase() === 'w' && !e.shiftKey) {
        const doc = activeDoc();
        if (doc) { e.preventDefault(); void closeTab(doc); }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  const activeKind = screen === 'editor' ? 'livro' : screen === 'plano' ? 'campanha' : screen === 'nota' ? 'nota' : screen === 'quadro' ? 'quadro' : null;
  const activeId = screen === 'editor' ? bookId : screen === 'plano' ? planId : screen === 'nota' ? noteId : screen === 'quadro' ? boardId : null;
  const tabs: ShellTab[] = docTabs.map((t): ShellTab => ({
    id: `${t.kind}:${t.id}`, kind: t.kind, label: t.title,
    icon: t.kind === 'livro' ? <BookOpen size={16} /> : t.kind === 'nota' ? <FileText size={16} /> : t.kind === 'quadro' ? <LayoutGrid size={16} /> : <Dices size={16} />,
    active: t.kind === activeKind && t.id === activeId,
    onSelect: () => { void activate(t); }, onClose: () => { void closeTab(t); },
  }));
  const info = screen === 'editor' ? <StatusSave /> : screen === 'plano' ? <RpgSaveBadge /> : screen === 'nota' ? <NoteSaveBadge /> : screen === 'quadro' ? <BoardSaveBadge /> : undefined;

  // Balão das áreas no alto (ADR-020): Início, os módulos visíveis (os futuros apagados), Arquivos e Configurações.
  const [settings, setSettings] = useState(false);
  const area: Partial<Record<ModuleId, 'livros' | 'memorias' | 'planejador'>> = { escrita: 'livros', quadro: 'memorias', rpg: 'planejador' };
  const icons: Record<ModuleId, JSX.Element> = {
    escrita: <PenLine size={16} />, quadro: <LayoutGrid size={16} />, financas: <Wallet size={16} />, imagens: <ImageIcon size={16} />, rpg: <Dices size={16} />,
  };
  const onHome = screen === 'home';
  const nav: NavItem[] = [
    { id: 'inicio', label: 'Início', icon: <House size={16} />, active: onHome && homeTab === 'inicio', onClick: () => { void goHome(); } },
    ...visibleModules(ext).map((p): NavItem => ({
      id: p.id, label: p.short, icon: icons[p.id], off: p.plannedFor,
      active: (p.id === 'escrita' && (screen === 'editor' || (onHome && homeTab === 'livros'))) || (p.id === 'quadro' && (screen === 'nota' || screen === 'quadro' || (onHome && (homeTab === 'memorias' || homeTab === 'quadros')))) || (p.id === 'rpg' && (screen === 'plano' || (onHome && homeTab === 'planejador'))),
      onClick: () => { const to = area[p.id]; if (to) void goArea(to); else say(`${p.name}: em breve, na versão ${p.plannedFor}`); },
    })),
    { id: 'arquivos', label: 'Arquivos', icon: <Folder size={16} />, sep: true, active: onHome && (homeTab === 'recentes' || homeTab === 'favoritos' || homeTab === 'lixeira'), onClick: () => { void goArea('recentes'); } },
    { id: 'configuracoes', label: 'Configurações', icon: <SlidersHorizontal size={16} />, iconOnly: true, active: settings, onClick: () => setSettings(true) },
  ];

  return (
    <>
      <Shell nav={nav} tabs={tabs} info={info}>
        {screen === 'home' ? <Home /> : screen === 'nota' ? <Suspense fallback={<div className="lazy-wait">Carregando as Memórias…</div>}><NoteScreen /></Suspense> : screen === 'quadro' ? <Suspense fallback={<div className="lazy-wait">Carregando o quadro…</div>}><BoardScreen /></Suspense> : screen === 'plano' ? <Suspense fallback={<div className="lazy-wait">Carregando o RPG…</div>}><PlanScreen /></Suspense> : <Suspense fallback={<div className="lazy-wait">Carregando a Escrita…</div>}><EditorScreen /></Suspense>}
      </Shell>
      {settings && <Settings onClose={() => setSettings(false)} />}
      <DialogHost />
      <Toasts />
      {busy && <div className="busy" role="status"><Loader2 size={22} className="spin" /> {busy}</div>}
    </>
  );
}
