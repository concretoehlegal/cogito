/*
 * Ponte para a extensão RPG (ADR-016): o código do RPG (Planejador, sistema de regras, cartas) fica num pacote
 * separado, carregado só quando uma campanha ou a lista de campanhas abre. O resto do app vê apenas isto: a campanha
 * aberta (id, nome, gravação) e as funções de abrir e fechar, que carregam o pacote na primeira vez.
 */
import { create } from 'zustand';

export type RpgSave = 'saved' | 'pending' | 'saving' | 'error';
export interface RpgDoc { id: string | null; name: string; save: RpgSave; savedAt: number }

/** Campanha aberta agora (resumo, para abas, atalhos e barra de status). */
export const useRpgDoc = create<RpgDoc>(() => ({ id: null, name: '', save: 'saved', savedAt: 0 }));

type RpgState = typeof import('./planner/state');
let loading: Promise<RpgState> | null = null;

/** Carrega o pacote do RPG (uma vez) e passa a espelhar a campanha aberta em useRpgDoc. */
export function loadRpg(): Promise<RpgState> {
  loading ??= import('./planner/state').then((m) => {
    const mirror = (s: ReturnType<typeof m.usePlan.getState>) => useRpgDoc.setState({ id: s.plan?.id ?? null, name: s.plan?.name ?? '', save: s.save, savedAt: s.savedAt });
    mirror(m.usePlan.getState());
    m.usePlan.subscribe(mirror);
    return m;
  });
  return loading;
}

export async function openPlan(id: string) { await (await loadRpg()).openPlan(id); }
/** Fecha a campanha aberta (gravando antes). Sem o pacote carregado, não há campanha aberta. */
export async function closePlan() { if (loading) await (await loading).closePlan(); }
/** Grava o que estiver pendente na campanha aberta. */
export async function flushPlan() { if (loading) await (await loading).flushPlan(); }
