/*
 * Quadro do Planejador: o quadro infinito é o do motor de quadro (src/core/board/Board.tsx); aqui ficam só as fichas de
 * campanha — cartas de personagem, molduras com ícone, imagens, cartões de texto — e o que os dois cliques abrem.
 */
import { Markdown } from '../core/Markdown';
import { findByTitle } from '../core/board/model';
import { BoardCard } from './BoardCard';
import { DEFAULT_SYSTEM, type RuleSystem } from '../game/system';
import { GameIcon } from '../game/icons';
import type { NodeType, Plan, PlanNode } from '../game/types';
import { api } from '../api';
import { TYPES, ratioOf, isChar, newNode } from './model';
import { planBoard, planFileUrl } from './state';
import { Board, createBoardController, type BoardSpec, type Tool } from '../core/board/Board';

export type { Tool };
const FALLBACK_SYS = DEFAULT_SYSTEM();

/* Controle do quadro usado pela barra de ferramentas e pelo painel (centralizar, enquadrar, criar no centro). */
export const canvas = createBoardController();

function NodeView({ n, nodes, planId, sys, selected, dim, onLink }: { n: PlanNode; nodes: PlanNode[]; planId: string; sys: RuleSystem; selected: boolean; dim: boolean; onLink: (t: string) => void }) {
  const t = TYPES[n.type];
  if (isChar(n.type)) {
    return <BoardCard n={n} width={n.w} imgUrl={(f) => planFileUrl(planId, f)} sys={sys} />;
  }
  if (n.type === 'moldura') {
    return <div className="pn-frame-label"><GameIcon id={n.icon} size={14} />{n.title || 'Moldura'}</div>;
  }
  if (n.type === 'imagem') {
    return (
      <div className="pn-image">
        {n.image ? <img src={planFileUrl(planId, n.image)} alt="" draggable={false} /> : <span className="pn-image-empty"><GameIcon id="camera" size={40} /><small>Sem imagem</small></span>}
        {n.title && <span className="pn-caption">{n.title}</span>}
      </div>
    );
  }
  // Notas, locais, itens, facções e sessões: cartões de texto como no Obsidian Canvas.
  return (
    <div className={`pn-doc-card${n.type === 'nota' ? ' plain' : ''}`}>
      <span className="pn-label">{n.title || t.label}</span>
      <div className="pn-doc">
        {n.image && (
          <figure className="pn-fig">
            <img src={planFileUrl(planId, n.image)} alt="" draggable={false} />
            {n.subtitle && <figcaption>{n.subtitle}</figcaption>}
          </figure>
        )}
        <h1 className="pn-h">{n.title || t.label}</h1>
        {(n.type !== 'nota' || (!n.image && n.subtitle)) && (
          <div className="pn-meta">
            {n.type !== 'nota' && <span className="pn-kind"><GameIcon id={n.icon} size={12} />{t.label}</span>}
            {!n.image && n.subtitle && <em>{n.subtitle}</em>}
          </div>
        )}
        {n.body ? <Markdown body={n.body} exists={(t) => !!findByTitle(nodes, t)} onLink={onLink} /> : !(selected || dim) && <p className="pn-empty">Vazio — escreva no painel à direita.</p>}
        {n.tags.length > 0 && <div className="pn-tags">{n.tags.map((g) => <span key={g}>#{g}</span>)}</div>}
      </div>
    </div>
  );
}

export function Canvas({ plan, search, textLinks, tool = 'mover', onToolDone }: { plan: Plan; search: string; textLinks: boolean; tool?: Tool; onToolDone?: () => void }) {
  const sys = plan.system ?? FALLBACK_SYS;
  const spec: BoardSpec<PlanNode> = {
    newNode: (type, x, y, extra) => newNode(type as NodeType, x, y, extra),
    renderNode: (n, ctx) => <NodeView n={n} nodes={plan.nodes} planId={plan.id} sys={sys} {...ctx} />,
    ratio: (n) => (isChar(n.type) ? ratioOf(n) : null),
    onOpen: (n) => window.dispatchEvent(isChar(n.type) ? new CustomEvent('plan:open-sheet', { detail: n.id }) : new CustomEvent('plan:edit-title')),
    putImage: (file, bytes) => api.planPutFile(plan.id, file.name || 'imagem.png', bytes),
    empty: (
      <div className="pc-empty">
        <GameIcon id="mapa" size={48} />
        <strong>Quadro vazio</strong>
        <span>Use a barra à esquerda para criar personagens, inimigos, locais e notas, ou dê dois cliques no quadro para uma nota rápida. Arraste imagens do computador direto para cá.</span>
      </div>
    ),
  };
  return <Board doc={plan} store={planBoard} controller={canvas} spec={spec} search={search} textLinks={textLinks} tool={tool} onToolDone={onToolDone} />;
}
