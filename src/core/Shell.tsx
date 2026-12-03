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

export const toggleTheme = () => setTheme(useApp.getState().theme === 'dark' ? 'light' : 'dark');

export function Shell({ tabs, info, children }: { tabs: ShellTab[]; info?: ReactNode; children: ReactNode }) {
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
      <div className="shell-body">{children}</div>
      <footer className="shell-status">
        <span className="shell-sys">▪ Sistema local / offline</span>
        {info && <span className="shell-info">{info}</span>}
        <span className="shell-say" aria-live="polite">{text}</span>
        {version && <span className="shell-ver">V.{version}</span>}
      </footer>
    </div>
  );
}
