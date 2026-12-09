# Arquitetura

Duas partes: **como o código está hoje** (auditoria de 2026-11-25, versão 0.17.0) e **para onde ele vai** (Genesis).

## 1. Arquitetura atual (0.17.0)

```
electron/
  main.cjs      processo principal: janela, protocolo cogito://, livros (books:*), backups, recuperação,
                biblioteca de PDFs, anexos, fontes do usuário, exportação (PDF/DOCX), corretor ortográfico
  planner.cjs   campanhas do Planejador (plan:*), arquivos das campanhas
  preload.cjs   ponte única para a interface: window.cogito (só ipcRenderer.invoke)
src/
  main.tsx, App.tsx   entrada; troca de tela por um único estado `screen` (home | editor | plano)
  store.ts            estado global (zustand) do Escritor, preferências (localStorage), salvamento
  model.ts            formato do livro (capítulos → seções → páginas com documento TipTap)
  api.ts              tipos da ponte window.cogito
  components/         Home, Escritor (editor, painéis, barra de ferramentas, sumário, leitor de PDF), Configurações
  editor/             extensões TipTap (imagens, formas, tabelas com fórmulas, blocos de RPG)
  export/             pdf.ts (impressão do Chromium), docx.ts (biblioteca docx)
  planner/            Planejador: quadro infinito, painéis, ficha completa, editor do sistema de regras
  game/               cartas, ícones próprios, sistema de regras (system.ts)
  lib/ dice/ styles/  utilidades, dados, fórmulas, guias, sons, temas
tests/                43 testes de unidade (node:test)
tests/e2e/            testes de interface (Playwright + Electron) — desde a 1.0-a
```

**Fluxo de dados:** a interface (sandbox, sem Node) chama `window.cogito.*` → `ipcMain.handle` no processo principal →
arquivos JSON em `Documentos/COGITO`. Imagens e arquivos são servidos pelo protocolo `cogito://app/...` com caminhos
validados; desde a 1.1-a, com CSP própria (`sandbox`, sem scripts) e `nosniff`, e a janela não navega para eles.
Gravação atômica (temporário + rename + `.bak`), fila por documento, backups e cópia de recuperação.

**Pontos fortes:** isolamento de contexto, sandbox, CSP restritiva, rede bloqueada, permissões negadas, validação de ids
e nomes, exportação só para caminhos aprovados, gravação à prova de queda.

**Limites (motivam o Genesis):** sem núcleo compartilhado (cada área grava, lista e apaga do seu jeito); referências
entre fichas por título; tudo carregado de uma vez (um JS de ~1,6 MB); estado do Escritor concentrado em `store.ts`;
estética de RPG e sazonal espalhada no CSS principal; preferências em `localStorage`.

## 2. Arquitetura-alvo (Genesis)

Quatro camadas conceituais:

| Camada | Onde | Responsabilidade |
| --- | --- | --- |
| **Core** | `electron/core/*`, `src/core/*` | Registro de objetos e arquivos, configurações, navegação, abas, eventos, segurança, busca, versões, integração entre módulos, registro de módulos, permissões de plano |
| **Local Engine** | processo principal + workers | Gravação, índice, exportação, cálculos (planilhas), imagens, backups locais — tudo no dispositivo |
| **Cloud Engine** | a partir da 1.4 | Autenticação, assinatura, sincronização, nuvem, IA, compartilhamento, colaboração — sempre opcional e validado no servidor |
| **Module System** | `src/core/modules.ts` + `src/modules/*` | Registro, ativação/desativação e carregamento sob demanda dos módulos |

```
electron/
  core/      storage.cjs (gravação atômica, .bak, backups, lixeira), workspace.cjs (registro de objetos e índice),
             settings.cjs, protocol.cjs, ipc.cjs
  modules/   writer.cjs (livros) · extensions/rpg.cjs (campanhas)
  main.cjs   só inicialização, janela e segurança da sessão
src/
  core/      shell (barra superior com abas, barra lateral, painel direito, barra de status), modules.ts, tabs.ts,
             events.ts, settings.ts, files.ts, entitlements.ts, account.ts
  design/    tokens.css e componentes base (ver DESIGN_SYSTEM.md)
  modules/   writer/ (existente) · board/, finance/, studio/ (versões seguintes)
  extensions/ rpg/ (existente)
```

### Contrato de módulo
```ts
interface ModuleDef {
  id: string; name: string; icon: string;
  kinds: string[];                     // tipos de objeto que o módulo cria e abre
  load: () => Promise<ModuleView>;     // tela carregada sob demanda (React.lazy)
  defaultEnabled: boolean;             // extensões (RPG) podem vir desligadas e ser ligadas nas Configurações
  requires?: string[];                 // permissões de plano (entitlements), quando houver
}
```
Regras: módulos não importam uns aos outros; usam o Core (registro de objetos, eventos, configurações, arquivos).
Um módulo desligado não é carregado.

### Estado depois da 1.0-f (o que já existe)
- `src/core/`: `Shell.tsx` (barra superior com o balão das áreas, coluna das abas à esquerda, barra de status — ADR-020), `shell.css`, `status.ts` (resposta
  curta da última ação; dicas de uma tela com `hint`, que somem ao sair dela), `PanelToggle.tsx` (painel direito recolhível, `Ctrl+.`), `modules.ts` (registro de módulos) e
  `useExtensions.ts` (extensões ligadas, das preferências). O Core não importa módulos.
- Composição no `App` (conhece os módulos; o Core recebe tudo pronto): `src/docTabs.ts` (abas de documento: só a ativa
  carregada, trocar grava e reabre) e `src/rpgBridge.ts` (tudo do RPG que fica no pacote principal: campanha aberta,
  abrir, fechar, gravar).
- O contrato real (`ModuleManifest` em `src/core/modules.ts`) tem id, nomes, tecla, pilar ou extensão, versão em que
  chega, o que oferece (`offers`: área, blocos de RPG, tabela de rolagem, dados) e permissões (`requires`). Ainda não
  tem `load` nem `kinds`: o RPG carrega sob demanda pela ponte e a tela do Escritor por `React.lazy` no `App`. O código
  da Escrita continua nas pastas de hoje (`src/components`, `src/editor`, `src/export`); movê-lo para
  `src/modules/writer` está no BACKLOG.
- Arquivos (1.0-e): `electron/core/workspace.cjs` (registro de objetos, favoritos e aberturas, lixeira própria,
  duplicar; pedidos `objects:*` e `trash:*`) e `electron/core/backup10.cjs` (cópia de segurança antes da 1.0). Na
  interface, `src/core/objects.ts` (lista compartilhada, favoritar, registrar aberturas) e `src/core/FavStar.tsx`; as
  telas Arquivos (Recentes, Favoritos) e Lixeira (`src/components/Arquivos.tsx`, `Lixeira.tsx`) são compostas pelo `App`.
- Configurações (1.0-f): `electron/core/settings.cjs` (`.cogito/configuracoes.json`; a ponte entrega o arquivo lido na
  carga da página) e `src/core/settings.ts` (`getSetting`, `setSetting`, migração do localStorage). Conta e planos,
  só locais: `src/core/plans.ts`, `entitlements.ts`, `account.ts`.
- Motor de quadro (1.1-b; ADR-016, item 3): `src/core/board/` — `model.ts` (peças, ligações, visão, geometria e links
  `[[…]]`), `links.ts` (formato e pontas das ligações), `store.ts` (`createBoardStore`: desfazer/refazer, seleção,
  gravação uma de cada vez), `Board.tsx` (o quadro infinito: zoom, laço, arrastar com guias, molduras, tamanho,
  ligações, Texto e Caixa de texto, imagens) e `board.css`. Conhece só as peças básicas (`texto`, `caixa`, `moldura`,
  `nota`, `imagem`); quem usa diz em `BoardSpec` como cada peça aparece, o que abrem os dois cliques e onde ficam as
  imagens. O Planejador (`src/planner/Canvas.tsx`) e os Quadros (1.1-d) usam o motor. Ganchos opcionais da 1.1-d:
  `editInline` (dois cliques editam a peça no lugar), `onLink` (o que fazem os `[[links]]`) e `drop` (soltar dados de
  outro painel no quadro). O
  motor não importa módulos (teste `tests/board.test.ts`). Os nomes das classes CSS (`plan-canvas`, `pc-*`, `pn-*`) vêm
  do Planejador e foram mantidos.
- Memórias (1.1-c; ADR-021): `electron/core/notes.cjs` (pasta `Memorias`, cabeçalho YAML, conflito, renomear com
  atualização de links; pedidos `notes:*`), registrado no `workspace.cjs` como tipo `nota`. Na interface,
  `src/memorias/` (`state.ts`: nota aberta e gravação; `links.ts`: funções puras de links, "citado por", busca e
  etiquetas; `NotesList.tsx`, `NoteScreen.tsx`, `memorias.css`), carregado sob demanda pela ponte `src/notesBridge.ts`
  (como o RPG). O Markdown leve (`src/core/markdown.ts` + `Markdown.tsx`) saiu do Planejador para o Core e serve aos dois.
- Quadros (1.1-d; ADR-021): `electron/core/boards.cjs` (pasta `Quadros`, `quadro.json` com `.bak` e cópias, imagens,
  pedidos `boards:*`, rota `cogito://app/__quadro/…`), registrado no `workspace.cjs` como tipo `quadro`. Na interface,
  `src/quadros/` (`state.ts`: quadro aberto, gravação, cartões de nota; `BoardScreen.tsx`, `BoardsList.tsx`,
  `quadros.css`), carregado sob demanda pela ponte `src/boardsBridge.ts`. Os Quadros leem e criam notas pelos pedidos
  `notes:*` (não importam `src/memorias/`); abrir uma nota a partir do quadro passa pelo `App`, que injeta a função
  de abrir documento (`setBoardDocOpener`).

### Referências entre objetos
Cada objeto tem um id persistente (ex.: `livro-…`, `plano-…`). Referências internas usam `cogito://obj/<id>`, que não
quebram ao renomear ou mover. Os links `[[Título]]` do Planejador continuam funcionando e podem ser resolvidos para ids.

## 3. Desempenho (metas iniciais da 1.0)
- JS inicial menor que o atual (~1,6 MB), com cada módulo carregado só ao abrir. Medido na 1.0-d: 1.551,5 kB →
  1.411,2 kB com o RPG à parte → **265,9 kB** com o Escritor à parte (pacotes sob demanda: Escritor 1.143,1 kB; RPG
  54,6 + 77,6 + 12,2 kB).
  Na 1.0-e: pacote inicial 279,9 kB (+14 kB: Arquivos, Lixeira, favoritos e o aviso da cópia de segurança); Escritor
  1.170,5 kB (+27 kB, com a estrela e o duplicar da lista de livros).
  Na 1.0-f: pacote inicial 282,3 kB (+2,4 kB: configurações, conta e planos).
  Na 1.1-a (TipTap 3): pacote inicial 284,1 kB (igual ao da 1.0.0); Escritor 1.286,7 kB.
- Nenhum motor de edição carregado na inicialização: feito na 1.0-d (o TipTap só carrega ao abrir um livro).
- Listas extensas virtualizadas (recentes, arquivos, quadros grandes) — a partir de quando passarem de algumas centenas de itens.
Métricas finas (tempo de abertura, memória) serão definidas medindo o app no computador de referência.
