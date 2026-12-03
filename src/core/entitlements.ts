/*
 * Permissões por plano (entitlements; docs/MONETIZATION.md, ADR-012). Na 1.0 só existe a versão local: plano Free,
 * sem conta e sem rede. Na 1.4 (Connect) o plano virá da conta, validado no servidor; a interface só esconde ou mostra.
 */
import { PLANS, type Plan } from './plans.ts';

export type EntitlementStatus = 'ativa' | 'em-atraso' | 'cancelada' | 'local';

export interface Entitlements {
  plan: Plan;
  status: EntitlementStatus;
  features: Record<string, boolean>;
  limits: Record<string, number>;
  /** Pode usar o recurso? Recurso desconhecido: não. */
  can(feature: string): boolean;
  /** Quanto resta da franquia (sem uso medido ainda: a franquia inteira). */
  remaining(limit: string): number;
}

export function createEntitlements(plan: Plan, status: EntitlementStatus, usage: Record<string, number> = {}): Entitlements {
  const def = PLANS[plan];
  // Só uma assinatura ativa libera o que é remoto: sem conta (local), cancelada ou em atraso, nada.
  const active = status === 'ativa';
  const features: Record<string, boolean> = Object.fromEntries(Object.entries(def.features).map(([k, v]) => [k, active && v]));
  const limits: Record<string, number> = Object.fromEntries(Object.entries(def.limits).map(([k, v]) => [k, active ? v : 0]));
  return {
    plan, status, features, limits,
    can: (feature) => features[feature] === true,
    remaining: (limit) => Math.max(0, (limits[limit] ?? 0) - (usage[limit] ?? 0)),
  };
}
