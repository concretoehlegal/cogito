/*
 * Registro de módulos (etapa 1.0-d; ADR-014, ADR-016): os quatro pilares e as extensões, cada um com o seu manifesto.
 * É daqui que a Início, a navegação, o trilho e o Escritor tiram o que mostrar. Pilares estão sempre presentes (os que
 * ainda não existem aparecem como "em breve"); extensões podem ser ligadas e desligadas (o RPG é a primeira).
 * Desligar uma extensão só a esconde: nenhum arquivo do usuário é apagado.
 */

export type ModuleId = 'escrita' | 'quadro' | 'financas' | 'imagens' | 'rpg';

/** O que um módulo oferece ao resto do app (o Core consulta isto em vez de os módulos se conhecerem). */
export type Offer =
  /** Uma área própria na Início (lista de documentos) e abas de documento. */
  | 'area'
  /** No Escritor: os blocos de RPG para inserir (ficha, criatura, item ou magia, nota do mestre, texto para leitura). */
  | 'escrita.blocos-rpg'
  /** No Escritor: a tabela de rolagem para inserir. */
  | 'escrita.tabela-rolagem'
  /** No Escritor: a aba Dados do painel direito. */
  | 'escrita.dados';

export interface ModuleManifest {
  id: ModuleId;
  /** Nome completo, nome curto (navegação) e tecla entre colchetes. */
  name: string; short: string; key: string;
  /** Número no cartão da Início ("01.") ou "Ext." e a linha de baixo. */
  num: string; sub: string;
  kind: 'pilar' | 'extensao';
  /** Versão do app em que chega (ROADMAP); ausente = já existe. */
  plannedFor?: string;
  offers: Offer[];
  /** Permissões de plano exigidas (entitlements, 1.0-f); vazio = disponível no Free. */
  requires: string[];
}

export const MODULES: ModuleManifest[] = [
  { id: 'escrita', name: 'Escrita', short: 'Escrita', key: '#', num: '01.', sub: 'Livros / Textos', kind: 'pilar', offers: ['area'], requires: [] },
  // Acende na 1.1-c só com as Memórias; os Quadros chegam na 1.1-d (ADR-021, detalhes da 1.1-c).
  { id: 'quadro', name: 'Quadro e Memórias', short: 'Quadro', key: '*', num: '02.', sub: 'Memórias / Notas', kind: 'pilar', offers: ['area'], requires: [] },
  { id: 'financas', name: 'Finanças', short: 'Finanças', key: '$', num: '03.', sub: 'Carteira / Orçamento', kind: 'pilar', plannedFor: '1.2', offers: [], requires: [] },
  { id: 'imagens', name: 'Editor de imagens', short: 'Imagens', key: '%', num: '04.', sub: 'Edição / Criação', kind: 'pilar', plannedFor: '1.3', offers: [], requires: [] },
  {
    id: 'rpg', name: 'RPG', short: 'RPG', key: '&', num: 'Ext.', sub: 'Campanhas / Fichas', kind: 'extensao',
    offers: ['area', 'escrita.blocos-rpg', 'escrita.tabela-rolagem', 'escrita.dados'], requires: [],
  },
];

/** Já existe (não é "em breve"). */
export const isAvailable = (m: ModuleManifest) => !m.plannedFor;

/** Extensões ligadas: id → ligada. Extensão ausente do mapa conta como desligada. */
export type ExtensionSwitches = Partial<Record<ModuleId, boolean>>;

/** Módulos que aparecem: todos os pilares e as extensões ligadas, na ordem do registro. */
export const visibleModules = (on: ExtensionSwitches): ModuleManifest[] => MODULES.filter((m) => m.kind === 'pilar' || on[m.id] === true);

/** Algum módulo visível e disponível oferece isto? */
export const isOffered = (offer: Offer, on: ExtensionSwitches) => visibleModules(on).some((m) => isAvailable(m) && m.offers.includes(offer));
