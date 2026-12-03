/*
 * Planos (docs/MONETIZATION.md; ADR-012). Definidos aqui, em configuração, e nunca em condicionais espalhadas pelo
 * código: os módulos perguntam ao serviço de permissões (`entitlements.ts`), nunca ao plano.
 * Recursos locais nunca dependem de plano — por isso só os recursos remotos aparecem aqui. Nenhum existe ainda: chegam
 * com a camada Connect (1.4). Preços e franquias são hipóteses e não aparecem na interface.
 */
export type Plan = 'free' | 'pro' | 'teams';

/** Recursos que dependem de serviço remoto (e de um plano que os financie). */
export const REMOTE_FEATURES = [
  { id: 'cloud.sync', name: 'sincronização entre computadores', since: '1.4' },
  { id: 'cloud.backup', name: 'cópias de segurança na nuvem', since: '1.4' },
  { id: 'cloud.storage', name: 'espaço na nuvem', since: '1.4' },
] as const;
export type RemoteFeature = (typeof REMOTE_FEATURES)[number]['id'];

export interface PlanDef {
  name: string;
  features: Record<RemoteFeature, boolean>;
  /** Franquias (hipóteses preliminares; validadas no servidor quando existirem). */
  limits: Record<string, number>;
}

const GB = 1024 ** 3;
export const PLANS: Record<Plan, PlanDef> = {
  free: { name: 'Free', features: { 'cloud.sync': false, 'cloud.backup': false, 'cloud.storage': false }, limits: { 'cloud.bytes': 0 } },
  pro: { name: 'PRO', features: { 'cloud.sync': true, 'cloud.backup': true, 'cloud.storage': true }, limits: { 'cloud.bytes': 50 * GB } },
  teams: { name: 'Teams', features: { 'cloud.sync': true, 'cloud.backup': true, 'cloud.storage': true }, limits: { 'cloud.bytes': 100 * GB } },
};
