/*
 * Painel direito recolhível (1.0-c, ADR-018): o mesmo botão e o mesmo atalho em todas as telas de documento.
 * O ícone de painel recolhe ou mostra; Ctrl+. alterna. Cada módulo guarda se o seu painel está aberto.
 */
import { useEffect, useRef } from 'react';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';

export const PANEL_SHORTCUT = 'Ctrl+.';

export function PanelToggle({ open, onToggle, label = 'Painel' }: { open: boolean; onToggle: () => void; label?: string }) {
  return (
    <button
      type="button" className="panel-toggle-r" aria-expanded={open}
      title={`${open ? 'Recolher' : 'Mostrar'} o painel (${PANEL_SHORTCUT})`} onClick={onToggle}
    >
      {open ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}<span>{label}</span>
    </button>
  );
}

/** Ctrl+. (ou Cmd+.) alterna o painel direito enquanto a tela estiver aberta. */
export function usePanelShortcut(toggle: () => void) {
  const fn = useRef(toggle);
  fn.current = toggle;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key === '.') { e.preventDefault(); fn.current(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
