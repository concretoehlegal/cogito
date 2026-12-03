/*
 * Configurações do app (1.0-f): guardadas em <dados>/.cogito/configuracoes.json pelo processo principal
 * (electron/core/settings.cjs). A ponte entrega o arquivo já lido quando a página carrega (`settingsInitial`), então a
 * leitura aqui é síncrona e a tela já abre com o tema e o tamanho certos.
 *
 * Primeira abertura (o arquivo não existe): copia do localStorage só as preferências (LEGACY abaixo) e manda gravar.
 * O localStorage não é apagado — a 0.17 continua lendo o que tinha. O histórico de rolagens e a página de cada PDF
 * continuam no localStorage: são estado de uso, não configuração.
 *
 * Gravar junta as mudanças por um instante (o volume e o zoom mudam várias vezes por segundo) e grava de uma vez.
 */
import type { CogitoApi } from '../api';

/** A ponte (fora do Electron, como nos testes de unidade, não existe: fica tudo só na memória). */
const api: Partial<CogitoApi> = typeof window !== 'undefined' && window.cogito ? window.cogito : {};

/** Chave no arquivo ← chave antiga no localStorage. */
const LEGACY: Record<string, string> = {
  prefs: 'cogito.prefs', theme: 'cogito.theme', viewMode: 'cogito.viewMode', zoom: 'cogito.zoom',
  rightTab: 'cogito.rightTab', planLinkStyle: 'cogito.planLinkStyle', planTextLinks: 'cogito.planTextLinks',
};

/** Lê as preferências antigas do localStorage, no formato do arquivo. Valores ilegíveis ficam de fora. */
export function legacyValues(read: (key: string) => string | null): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, old] of Object.entries(LEGACY)) {
    let raw: string | null = null;
    try { raw = read(old); } catch { /* sem acesso */ }
    if (raw === null) continue;
    if (key === 'planTextLinks') { out[key] = raw !== '0'; continue; } // gravado como '0'/'1', não JSON
    try {
      const v: unknown = JSON.parse(raw);
      if (key === 'rightTab' && v === null) out[key] = false; // painel direito fechado
      else if (v !== null) out[key] = v;
    } catch { /* ilegível: fica o padrão */ }
  }
  return out;
}

const initial = api.settingsInitial ?? { exists: false, values: {} };
const values: Record<string, unknown> = { ...initial.values };

if (!initial.exists && api.settingsMigrate) {
  Object.assign(values, legacyValues((k) => localStorage.getItem(k)));
  void api.settingsMigrate({ ...values }).catch(() => { /* tenta de novo na próxima abertura */ });
}

export function getSetting<T>(key: string, fallback: T): T {
  return key in values ? (values[key] as T) : fallback;
}

let pending: Record<string, unknown> = {};
let timer: ReturnType<typeof setTimeout> | undefined;

/** Grava agora o que estiver esperando (ao fechar a janela ou recarregar). */
export function flushSettings(): Promise<unknown> {
  clearTimeout(timer); timer = undefined;
  const patch = pending; pending = {};
  if (!Object.keys(patch).length || !api.settingsSet) return Promise.resolve(true);
  return api.settingsSet(patch).catch(() => false);
}

export function setSetting(key: string, value: unknown) {
  values[key] = value;
  pending[key] = value;
  clearTimeout(timer);
  timer = setTimeout(() => { void flushSettings(); }, 250);
}

if (typeof window !== 'undefined') window.addEventListener('beforeunload', () => { void flushSettings(); });
