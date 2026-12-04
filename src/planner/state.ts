/* Campanha aberta no Planejador: usa o estado do motor de quadro (src/core/board/store.ts). */
import { api, errorText } from '../api';
import { toast, useApp } from '../store';
import type { Plan } from '../game/types';
import { fitCardRoom } from './model';
import { normalizePlan } from '../game/system';
import { setCardLabels } from '../game/Cards';
import { createBoardStore } from '../core/board/store';

export type { SaveState } from '../core/board/store';

const board = createBoardStore<Plan>({
  save: (p) => api.planSave(p),
  snapshot: (p) => ({ nodes: p.nodes, links: p.links, name: p.name, description: p.description, icon: p.icon, color: p.color }),
  onSaveError: (e) => toast(`Não foi possível salvar o quadro: ${errorText(e)}`, 'error'),
});
/** Quadro da campanha aberta (para o motor de quadro) e o seu estado (o documento fica em `doc`). */
export const planBoard = board;
export const usePlan = board.use;
export const { edit, undo, redo, select } = board;
/** Grava o que estiver pendente (ao sair do quadro ou fechar o app). */
export const flushPlan = board.flush;

export async function openPlan(id: string) {
  try {
    const plan = normalizePlan(await api.planLoad(id));
    setCardLabels(plan.system!);
    // Chefes antigos (cartas estreitas) passam ao formato largo, empurrando para a direita o que estava ao lado.
    for (const n of plan.nodes) fitCardRoom(plan.nodes, n);
    board.load(plan, plan.updatedAt);
    useApp.setState({ screen: 'plano' });
  } catch (e) { toast(errorText(e), 'error'); }
}
export async function closePlan() {
  await flushPlan();
  board.clear();
  useApp.setState({ screen: 'home', homeTab: 'planejador' });
}
export const planFileUrl = (planId: string, name: string) => `cogito://app/__plan/${planId}/${encodeURIComponent(name)}`;
