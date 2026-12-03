/*
 * Shell do COGITO (ADR-018, ADR-020): a moldura comum de todas as telas.
 * Barra superior — o Cogito à esquerda, as áreas num balão centralizado e o tema à direita; é também a área de
 * arrastar a janela e deixa espaço para os botões do Windows à direita. Coluna à esquerda — as abas dos documentos
 * abertos e, embaixo, a conta local. Barra de status — sistema local, a informação do documento aberto (ex.:
 * salvamento) e a resposta da última ação. Quem monta as áreas e as abas é o App: a shell não conhece os módulos.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Monitor, Moon, Sun, X } from 'lucide-react';
import { api } from '../api';
import { BrandLogo, XmasLights } from '../components/Logo';
import { xmasOn } from '../lib/season';
import { setTheme, useApp } from '../store';
import { accountService } from './account';
import { useStatus } from './status';
import './shell.css';

/** Aba de um documento aberto (livro, campanha). */
export interface ShellTab {
  id: string;
  /** Tipo do documento ("livro", "campanha"…), para estilo e testes. */
  kind: string;
  label: string;
  icon: ReactNode;
  active: boolean;
  onSelect: () => void;
  onClose: () => void;
}

/** Item do balão de navegação: uma área (Início, Escrita…), Arquivos ou Configurações. */
export interface NavItem {
  id: string;
  label: string;
  icon: ReactNode;
  /** Área aberta agora. */
  active?: boolean;
  /** Versão prevista de algo que ainda não existe (aparece apagado; clicar só avisa). */
  off?: string;
  /** Só o ícone (o nome fica na dica e na leitura de tela). */
  iconOnly?: boolean;
  /** Começa um grupo novo (separador antes). */
  sep?: boolean;
  onClick: () => void;
}

export const toggleTheme = () => setTheme(useApp.getState().theme === 'dark' ? 'light' : 'dark');

function NavPill({ items }: { items: NavItem[] }) {
  return (
    <nav className="shell-nav" aria-label="Áreas">
      {items.map((i) => {
        const tip = i.off ? `${i.label}: em breve, versão ${i.off}` : i.label;
        return (
          <span key={i.id} className="shell-nav-slot">
            {i.sep && <span className="shell-nav-sep" aria-hidden="true" />}
            <button
              type="button" data-nav={i.id}
              className={`shell-nav-item${i.active ? ' on' : ''}${i.off ? ' off' : ''}${i.iconOnly ? ' icon' : ''}`}
              aria-label={tip} aria-disabled={i.off ? true : undefined} aria-current={i.active ? 'page' : undefined}
              title={tip} onClick={i.onClick}
            >
              {i.icon}
              {!i.iconOnly && <span className="l">{i.label}</span>}
              {i.off && <small>{i.off}</small>}
            </button>
          </span>
        );
      })}
    </nav>
  );
}

function TabColumn({ tabs }: { tabs: ShellTab[] }) {
  const account = accountService.current();
  return (
    <aside className="shell-side" aria-label="Documentos abertos">
      <div className="shell-side-head"><span>Abertos</span>{tabs.length > 0 && <span className="n">{tabs.length}</span>}</div>
      <div className="shell-tabs" role="tablist" aria-label="Abas" aria-orientation="vertical">
        {tabs.map((t) => (
          <div key={t.id} className={`shell-tab${t.active ? ' on' : ''}`} data-tab={t.id} data-kind={t.kind}>
            <button type="button" role="tab" aria-selected={t.active} className="shell-tab-name" title={t.label} onClick={t.onSelect}>
              {t.icon}<span className="l">{t.label}</span>
            </button>
            <button type="button" className="shell-tab-x" aria-label={`Fechar ${t.label}`} title="Fechar" onClick={t.onClose}><X size={14} /></button>
          </div>
        ))}
      </div>
      {tabs.length === 0
        ? <p className="shell-side-hint">Nenhum documento aberto. Livros e campanhas que você abrir aparecem aqui.</p>
        : <p className="shell-side-hint">Ctrl+Tab troca · Ctrl+W fecha</p>}
      <span className="grow" />
      {!account.signedIn && (
        <div className="shell-account">
          <span className="ic"><Monitor size={16} /></span>
          <span className="t"><b>Uso local, sem conta</b><small>Plano Free · sem internet</small></span>
        </div>
      )}
    </aside>
  );
}

export function Shell({ nav, tabs, info, children }: { nav: NavItem[]; tabs: ShellTab[]; info?: ReactNode; children: ReactNode }) {
  const theme = useApp((s) => s.theme);
  const xmas = useApp((s) => xmasOn(s.prefs.xmas));
  const text = useStatus((s) => s.text);
  const [version, setVersion] = useState('');
  useEffect(() => { api.info().then((i) => setVersion(i.version), () => {}); }, []);
  const themeLabel = `Tema ${theme === 'dark' ? 'escuro' : 'claro'} (trocar)`;

  return (
    <div className="shell">
      <header className="shell-top">
        <div className="shell-brand">
          <span className="shell-logo" title="COGITO"><BrandLogo size={32} /></span>
          <span className="shell-name">COGITO</span>
        </div>
        <NavPill items={nav} />
        <div className="shell-actions">
          <button type="button" className="shell-theme" aria-label={themeLabel} title={themeLabel} onClick={toggleTheme}>
            {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
        {xmas && <XmasLights />}
      </header>
      <div className="shell-body">
        <TabColumn tabs={tabs} />
        <div className="shell-main">{children}</div>
      </div>
      <footer className="shell-status">
        <span className="shell-sys"><i aria-hidden="true" />Sistema local · sem internet</span>
        {info && <span className="shell-info">{info}</span>}
        <span className="shell-say" aria-live="polite">{text}</span>
        {version && <span className="shell-ver">V.{version}</span>}
      </footer>
    </div>
  );
}
