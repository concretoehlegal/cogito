/*
 * Shell do COGITO (etapa 1.0-c; ADR-011, ADR-017, ADR-018): a moldura comum de todas as telas.
 * Barra superior — o Cogito, as abas e o tema; é também a área de arrastar a janela e deixa espaço para os botões do
 * Windows à direita. Barra de status — sistema local, a informação do documento aberto (ex.: salvamento) e a resposta
 * em forma de prompt. Quem monta as abas é o App: a shell não conhece os módulos.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { api } from '../api';
import { BrandLogo, XmasLights } from '../components/Logo';
import { xmasOn } from '../lib/season';
import { setTheme, useApp } from '../store';
import { useStatus } from './status';
import './shell.css';

export interface ShellTab {
  id: string;
  /** Tipo da aba ("inicio", "livro", "campanha"…), para estilo e testes. */
  kind: string;
  /** Tecla entre colchetes antes do nome (ex.: "~" para a Início, "#" para um livro). */
  key: string;
  label: string;
  active: boolean;
  onSelect: () => void;
  /** Fechar a aba (ausente: não fecha, como a Início). */
  onClose?: () => void;
}

/** Item do trilho lateral (telas de documento): tecla, nome e seção, como na navegação da Início. */
export interface RailItem {
  key: string; label: string; section: string;
  /** Área aberta agora. */
  active?: boolean;
  /** Versão prevista de algo que ainda não existe (aparece apagado; clicar só avisa). */
  off?: string;
  onClick: () => void;
}

/** Trilho fino (ADR-018): só as teclas; [»] expande por cima do conteúdo com os nomes. Esc ou clicar fora recolhe. */
function ShellRail({ items }: { items: RailItem[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const sections = [...new Set(items.map((i) => i.section))];
  return (
    <nav className={`shell-rail${open ? ' open' : ''}`} aria-label="Navegação">
      {open && <div className="shell-rail-scrim" onClick={() => setOpen(false)} />}
      <div className="shell-rail-panel">
        <button type="button" className="shell-rail-toggle" aria-expanded={open} title={open ? 'Recolher a navegação (Esc)' : 'Expandir a navegação'} onClick={() => setOpen(!open)}>
          {open ? '[«] Recolher' : '[»]'}
        </button>
        {sections.map((sec) => (
          <div key={sec} className="shell-rail-sec">
            {open && <h3>/ {sec}</h3>}
            {items.filter((i) => i.section === sec).map((i) => (
              <button
                key={i.key} type="button" className={`shell-rail-item${i.active ? ' on' : ''}${i.off ? ' off' : ''}`}
                aria-label={i.off ? `${i.label}: em breve, versão ${i.off}` : i.label} aria-disabled={i.off ? true : undefined} aria-current={i.active ? 'page' : undefined}
                title={i.off ? `${i.label}: em breve, versão ${i.off}` : i.label} onClick={() => { setOpen(false); i.onClick(); }}
              >
                <span className="k">[{i.key}]</span>
                {open && <span className="l">{i.label}</span>}
                {open && i.off && <small>v{i.off}</small>}
              </button>
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
}

export const toggleTheme = () => setTheme(useApp.getState().theme === 'dark' ? 'light' : 'dark');

export function Shell({ tabs, info, rail, children }: { tabs: ShellTab[]; info?: ReactNode; rail?: RailItem[]; children: ReactNode }) {
  const theme = useApp((s) => s.theme);
  const xmas = useApp((s) => xmasOn(s.prefs.xmas));
  const text = useStatus((s) => s.text);
  const [version, setVersion] = useState('');
  useEffect(() => { api.info().then((i) => setVersion(i.version), () => {}); }, []);

  return (
    <div className="shell">
      <header className="shell-top">
        <span className="shell-logo" title="COGITO"><BrandLogo size={36} /></span>
        <span className="shell-name">COGITO</span>
        <nav className="shell-tabs" role="tablist" aria-label="Abas">
          {tabs.map((t) => (
            <div key={t.id} className={`shell-tab${t.active ? ' on' : ''}`} data-tab={t.id} data-kind={t.kind}>
              <button type="button" role="tab" aria-selected={t.active} className="shell-tab-name" title={t.label} onClick={t.onSelect}>
                [{t.key}] {t.label}
              </button>
              {t.onClose && <button type="button" className="shell-tab-x" aria-label={`Fechar ${t.label}`} title="Fechar" onClick={t.onClose}><X size={13} /></button>}
            </div>
          ))}
        </nav>
        <span className="grow" />
        <button type="button" className="shell-btn shell-theme" onClick={toggleTheme}>[T] Tema: {theme === 'dark' ? 'escuro' : 'claro'}</button>
        {xmas && <XmasLights />}
      </header>
      <div className="shell-body">
        {rail && <ShellRail items={rail} />}
        <div className="shell-main">{children}</div>
      </div>
      <footer className="shell-status">
        <span className="shell-sys">▪ Sistema local / offline</span>
        {info && <span className="shell-info">{info}</span>}
        <span className="shell-say" aria-live="polite">{text}</span>
        {version && <span className="shell-ver">V.{version}</span>}
      </footer>
    </div>
  );
}
