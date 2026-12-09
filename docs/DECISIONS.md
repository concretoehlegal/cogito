# Decisões arquiteturais (ADRs)

Cada decisão tem contexto, decisão, alternativas e estado. **Aprovada** = o dono do produto aprovou; não reverter sem nova aprovação.
**Quando duas decisões conflitam, vale a mais recente** (decidido em 2026-12-03); a mais antiga continua aqui como histórico.

---

## ADR-001 — Manter a pilha atual
- **Estado:** aprovada (2026-11-25).
- **Contexto:** o app já usa Electron 45, React 18, TypeScript 7, Vite 8, zustand + immer e TipTap 2, com 43 testes de
  unidade, build e publicação funcionando.
- **Decisão:** manter. Reorganizar em camadas (Core, módulos), sem trocar framework por preferência.
- **Alternativas consideradas:** Tauri (menor, mas reescreveria o processo principal e as integrações de PDF/impressão);
  reescrever a interface em outro framework (sem ganho que pague o risco).

## ADR-002 — Numeração de versões: o Genesis começa na 1.0
- **Estado:** aprovada (2026-11-25).
- **Contexto:** o app publicado está na 0.17.0; o plano Genesis previa marcos 0.1 a 0.5 e 1.0. Voltar para 0.1 quebraria
  a ordem das versões e os links de download.
- **Decisão:** a ordem continua e o Genesis começa na **1.0**: Foundation **1.0**, Knowledge **1.1**, Life **1.2**,
  Create **1.3**, Connect **1.4**; o lançamento comercial (antes "Genesis 1.0") passa a ser o marco seguinte
  (provisoriamente **2.0**). Correções viram 1.0.1, 1.0.2…
- **Alternativas:** seguir 0.18, 0.19… até a 1.0 comercial (preterida pelo dono do produto).

## ADR-003 — Arquivos como fonte da verdade, índice reconstruível
- **Estado:** aprovada (2026-11-25).
- **Decisão:** cada documento continua sendo um arquivo legível na pasta do usuário. Um **registro de objetos** (índice)
  guarda id, tipo, módulo, título, datas, etiquetas, favorito, arquivado e caminho; ele pode ser apagado e reconstruído
  varrendo a pasta. Começa em JSON; SQLite só depois de uma verificação técnica (ex.: `node:sqlite` no Node do Electron)
  e quando a busca universal precisar.
- **Alternativas:** banco SQLite como fonte da verdade (arquivos deixariam de ser do usuário de forma legível; migração
  arriscada); IndexedDB na interface (preso ao navegador, fora da pasta do usuário).

## ADR-004 — Migração sem mover arquivos na 1.0
- **Estado:** aprovada (2026-11-25).
- **Decisão:** na 1.0 nenhum arquivo do usuário muda de lugar ou de formato. Os formatos `livro.json` e `plano.json`
  continuam iguais; o registro de objetos aponta para as pastas atuais. Antes da primeira abertura da 1.0, cópia de
  segurança completa de `Documentos/COGITO` (cópia, nunca mover), com verificação. Ver `MIGRATION.md`.

- **Atualização (2026-12-03):** confirmada a cópia **completa** (inclusive a Biblioteca de PDFs). Feita em
  `electron/core/backup10.cjs`; a pasta `.cogito`, criada pela própria 1.0, fica de fora.

## ADR-005 — Testes de interface e linter no repositório
- **Estado:** aprovada (2026-11-25), com ajuste no linter (ADR-005b).
- **Decisão:** os roteiros de teste de interface (Playwright controlando o Electron) passam a viver em `tests/e2e` e a
  rodar no CI. Dependência de desenvolvimento: `playwright` (Apache-2.0), na mesma versão usada no ambiente de testes,
  só com `_electron` (não baixa navegadores).

## ADR-005b — Linter: oxlint no lugar do ESLint
- **Estado:** em vigor (2026-11-25); aprovada como "ESLint (MIT)", trocado por incompatibilidade técnica.
- **Contexto:** o TypeScript 7 do projeto é o compilador nativo, sem a API em JavaScript (`require('typescript')` não
  expõe `createSourceFile`). O `typescript-eslint`, necessário para o ESLint ler TypeScript, depende dessa API.
- **Decisão:** usar o **oxlint** (MIT, dependência só de desenvolvimento), que lê TypeScript/JSX sozinho e implementa as
  regras do ESLint, inclusive `react-hooks`, respeitando os comentários `eslint-disable` existentes.
- **Alternativas:** instalar um TypeScript 5 paralelo só para o ESLint (duas versões do compilador, frágil); Biome (MIT,
  também viável; o oxlint mantém os nomes e comentários de regra do ESLint já usados no código).

## ADR-006 — TipTap 2 → 3 antes de importar documentos de terceiros
- **Estado:** aprovada (2026-11-25); **aplicada em 2026-12-04** (1.1-a): TipTap 3.35 (MIT). Saem os pacotes
  `@tiptap/extension-underline` e `extension-table-row/header/cell` (o sublinhado vem no StarterKit e as partes da
  tabela no `@tiptap/extension-table`). Links e parágrafo final automático do StarterKit 3 ficam desligados para o
  `livro.json` continuar igual.
- **Contexto:** `npm audit` aponta aviso moderado no `@tiptap/core` ≤ 3.30.3 (`mergeAttributes` e `__proto__`). Pouco
  relevante enquanto só se editam documentos próprios; passa a importar com importação de DOCX/Markdown.
- **Decisão:** migrar para o TipTap 3 na 1.1, antes de qualquer importação de documentos de terceiros.

## ADR-007 — Somente Windows por enquanto
- **Estado:** aprovada (2026-11-25).
- **Decisão:** desenvolvimento, testes e publicação só para Windows. macOS e Linux ficam para depois (custos: Apple
  Developer Program, assinatura/notarização; empacotamento Linux). O código não deve impedir o porte.
- **Pendências registradas para o porte:** menu de aplicativo mínimo no macOS (hoje `Menu.setApplicationMenu(null)`
  desliga Cmd+C/V/Q); corretor ortográfico do sistema no Mac; build e testes em cada plataforma.

## ADR-008 — Custos futuros conhecidos
- **Estado:** aprovada (2026-11-25) como registro; nenhuma despesa autorizada.
- Nenhum custo na 1.0. Previstos a partir da 1.4: provedor de autenticação e banco, armazenamento em nuvem, IA por API,
  taxas de pagamento, certificado de assinatura de código Windows (para remover o aviso do SmartScreen) e, no porte, o
  Apple Developer Program. Valores a cotar na época; nenhuma contratação sem aprovação.

## ADR-009 — CHANGELOG continua na raiz
- **Estado:** aprovada (2026-11-25).
- **Decisão:** `CHANGELOG.md` fica na raiz (o fluxo de publicação e `scripts/release-notes.cjs` o leem). Não existe
  `docs/CHANGELOG.md`.

## ADR-010 — Enfeites sazonais opcionais
- **Estado:** aprovada (2026-11-25).
- **Decisão:** o tema de Natal vira um tema sazonal opcional, isolado do núcleo, desligado por padrão fora de época.
- **Atualização (ADR-017):** o tema continua, com o visual redesenhado em 8 bits/terminal.

## ADR-011 — Shell nova no lugar da tela inicial atual
- **Estado:** aprovada (2026-11-25).
- **Decisão:** a tela inicial com abas Escritor / Planejador (o Bestiário saiu — ADR-015) dá lugar à shell do Genesis (barra superior com
  abas, barra lateral, painel direito, barra de status). O visual verde-limão/noir sai da interface principal e fica só
  no módulo RPG.
- **Atualização (ADR-017):** a shell continua; a tela Início dentro dela é a constelação e vem antes da shell. O
  verde-limão do RPG sai: o RPG segue a mesma paleta do resto do app.

## ADR-013 — Cor de destaque da interface principal
- **Estado:** substituída pelo ADR-017 (2026-12-02); proposta na 1.0-b, nunca confirmada.
- **Contexto:** com o verde-limão restrito ao RPG (ADR-011), a interface principal precisava de um destaque próprio.
- **Decisão:** destaque azul-lavanda sóbrio — `#8f98f5` no tema escuro e `#4a55c9` no claro —, usado só em seleção,
  foco e ação principal. Trocar é mudar os tokens `--accent*` em `src/design/tokens.css`.
- **Alternativas:** destaque monocromático (branco/preto, mais austero, menos legível em seleção e foco); manter o
  verde-limão (contraria o ADR-011).

## ADR-012 — Cadastro e provedor de autenticação: adiado
- **Estado:** pendente de decisão (prazo: antes da 1.4).
- **Decisão até lá:** nenhuma tela de login simulada. Na 1.0 entram só as interfaces locais `AccountService` e
  `Entitlements` (plano Free definido em configuração, sem rede).
- **Feito (1.0-f, 2026-12-03):** `src/core/account.ts`, `entitlements.ts` e `plans.ts`; nas Configurações, só o estado
  real ("Uso local, sem conta"). Sem perfil local: nada no app usaria o nome.

## ADR-014 — COGITO generalista, com quatro pilares
- **Estado:** aprovada (2026-11-26), exceto o item marcado como proposta.
- **Contexto:** o plano Genesis listava oito módulos (Writer, Sheets, Studio, Canvas, Vault, Projects, Suas Finanças,
  RPG) e ainda dava ao RPG um lugar central. O dono do produto definiu o foco: uma ferramenta generalista.
- **Decisão:** quatro pilares — **Escrita** (`writer`), **Quadro e Memórias** (`board`: quadro negro no espírito do Miro
  e banco de memórias no espírito do Obsidian, na mesma base), **Finanças** (`finance`) e **Editor de imagens e criação**
  (`studio`, no espírito do Affinity). A ordem das versões continua: 1.1 Escrita + Quadro e Memórias, 1.2 Finanças,
  1.3 Editor de imagens.
- **Proposta (aguarda confirmação):** Planilhas (Sheets) e Projetos/tarefas saem das versões planejadas e ficam como
  ideias para depois dos quatro pilares.

## ADR-015 — Bestiário removido
- **Estado:** aprovada (2026-11-26).
- **Decisão:** o Bestiário (combate em turnos, IA das criaturas, intérprete de ações, fundos de mesa) sai do app na 1.0.
  Código removido: `src/hunt`, a aba da tela inicial, o pedido `hunt:pickBackground` e a rota `__huntbg` do processo
  principal, os botões "Enfrentar no Bestiário" e "Caçar com esta ficha", a parte de crítico e armadura do editor do
  sistema e o campo "No Bestiário" das cartas.
- **Dados preservados:** a pasta `Documentos/COGITO/Bestiario` fica no disco, intocada. Os campos que só o Bestiário
  usava (`system.combat.crit`, `system.combat.armor`, `card.hunt`, `sheet.ai`) continuam no `plano.json` e são
  mantidos pela normalização; nenhum arquivo muda de formato. As preferências do Bestiário (fundo, círculo de runas,
  escurecer) saem das preferências do app (eram só do `localStorage`).
- **Volta atrás:** o código está no histórico do git (até a 0.17.0).

## ADR-016 — RPG como extensão à parte
- **Estado:** aprovada (2026-12-03); sugerida pelo dono do produto em 2026-11-26 ("uma extensão à parte, que fica em
  uma loja de extensões").
- **Decisão proposta:**
  1. Na 1.0-d, o registro de módulos ganha um contrato de **extensão** (manifesto com id, nome, versão, permissões e o
     que a extensão oferece), carregada sob demanda e sem acesso direto a outros módulos — só pelo Core.
  2. O RPG (Planejador de campanhas, sistema de regras, fichas e cartas) é a primeira extensão. Enquanto não houver
     loja, vem junto com o instalador, **desligada** para quem não tem campanhas e **ligada** para quem já tem (ninguém
     perde acesso ao que criou). Liga e desliga nas Configurações.
  3. O quadro genérico vai para o pilar Quadro e Memórias; a extensão RPG passa a usá-lo em vez de ter o seu.
  4. A **loja de extensões** precisa de rede e entra com a camada Connect (1.4): pacotes assinados e verificados,
     instalação também a partir de um arquivo local (sem rede) e remoção que não apaga os dados do usuário.
- **Detalhes confirmados (2026-12-03):**
  - Com o RPG desligado, o Escritor esconde os botões de **Blocos de RPG**, a **Tabela de rolagem** e a aba **Dados**;
    livros que já têm esses blocos continuam abrindo e exportando iguais (são conteúdo).
  - "Quem já tem campanhas": na primeira abertura desta versão, o app olha a pasta `Planejador` e guarda a escolha
    (`rpg` nas preferências). Desligar só esconde; religar mostra tudo de novo.
  - O item 3 (o RPG usar o quadro do pilar Quadro e Memórias) fica para a 1.1, quando o pilar existir.
  - **Item 3 aplicado em 2026-12-06 (1.1-b):** o quadro saiu de `src/planner` para o motor de quadro do Core
    (`src/core/board/`); o Planejador já usa o motor, sem mudança para o usuário nem no `plano.json`.
- **Alternativas:** manter o RPG como módulo embutido (contraria o foco generalista); separar num app próprio (dois
  produtos para manter).

## ADR-017 — Identidade: constelação, mascote Cogito, estilo terminal e paleta preto, branco e oliva
- **Estado:** aprovada (2026-12-02), a partir de um protótipo visual aprovado pelo dono do produto.
- **Contexto:** o dono do produto definiu a identidade do COGITO como app de produtividade: interface de terminal
  minimalista, um mascote em 8 bits e a tela inicial como um mapa de constelação dos pilares.
- **Decisão:**
  1. **Tela Início em constelação.** O Cogito fica no centro; cada pilar é um planeta ligado a ele por linhas
     tracejadas num quadro pontilhado: Escrita, Quadro e Memórias (1.1), Finanças (1.2), Editor de imagens (1.3) e a
     extensão RPG. O que ainda não existe aparece apagado, com "Em breve / versão", e não abre nada. A shell do
     ADR-011 continua; a constelação é a sua página Início.
  2. **Ordem.** A constelação substitui já a tela inicial atual (abas Escritor / Planejador), antes da shell; a shell
     entra depois em volta dela. A página Início sai da etapa 1.0-g e vai para a nova etapa 1.0-b2.
  3. **Mascote e logo: Cogito.** Um olho em pixel art chapada (sem contorno), com bracinhos e perninhas, em
     verde-oliva. Animado: segue o mouse com a pupila, pisca, balança, bate os pés, aponta para o planeta sob o mouse,
     sorri e pula ao abrir, faz cara de dúvida diante do que não existe ainda e dorme quando ninguém mexe. Com
     "reduzir movimento" do sistema, as animações param (o olhar continua seguindo). É desenhado em código (grade de
     pixels), sem arquivo de imagem nem dependência, e também vira o ícone do aplicativo.
  4. **Estilo terminal minimalista.** Interface em IBM Plex Mono (já embutida pelo `@fontsource/ibm-plex-mono`);
     rótulos em maiúsculas com "/" e atalhos entre colchetes (`[~] Início`); grade pontilhada; linhas tracejadas em
     ângulo reto; cartões com faixa no topo e sombra dura; cantos retos; barra de status com respostas em forma de
     prompt (`> …`).
  5. **Paleta da base estrutural:** só preto, branco e suas variações, mais verde-oliva — `#7b8a3b` no Cogito,
     destaque `#a3ae5e` no tema escuro e `#5f6b28` no claro. Tema escuro sobre preto; tema claro sobre creme
     (`#ebe6d3`, variação de branco). Vale para o app inteiro, inclusive o RPG e os pilares futuros (Finanças com visual
     inspirado numa carteira).
  6. **Exceções:** (a) as cores escolhidas pelo usuário (campanhas, fichas, cartas, texto e imagens dos livros) não
     mudam, e os seletores de cor continuam oferecendo todas as cores de antes — são conteúdo, não estrutura;
     (b) o vermelho continua indicando perigo e erro (excluir, falhas); (c) o tema de Natal continua (ADR-010), com o
     visual em 8 bits/terminal.
- **Substitui:** o ADR-013 (azul-lavanda) e, no ADR-011, o verde-limão do RPG. Os princípios do `DESIGN_SYSTEM.md`
  (Inter, cantos arredondados, nada de estética de jogo) foram revistos.
- **Alternativas:** manter o Design System da 1.0-b (lavanda, Inter); a primeira versão do protótipo (planetas coloridos,
  mascote azul com contorno, fonte de pixel). Preteridas pelo dono do produto.
- **Volta atrás:** só interface; nenhum arquivo do usuário muda de lugar ou de formato.

## ADR-018 — Shell: abas, trilho lateral e fim dos botões de voltar
- **Estado:** aprovada (2026-12-02).
- **Contexto:** a etapa 1.0-c (ADR-011) traz a moldura comum do app. O estado do Escritor e do Planejador guarda um
  livro e uma campanha por vez.
- **Decisão:**
  1. **Moldura comum** (`src/core/Shell.tsx`) em volta de todas as telas: barra superior (o Cogito, as abas, o tema; é a
     área de arrastar a janela) e barra de status (sistema local, o salvamento do documento aberto, a resposta em forma
     de prompt e a versão). Quem monta as abas é o `App`: a shell não importa os módulos.
  2. **Abas:** a Início mais vários documentos abertos (livros e campanhas). Trocar de aba grava o documento atual e
     reabre o outro do disco; o histórico de desfazer não sobrevive à troca. Fechar a aba grava antes.
  3. **Barra lateral** nas telas de documento: um **trilho fino** com a navegação da Início (`[~]`, `[#]`, `[&]`, `[=]`),
     que se expande ao clicar.
  4. Saem os botões de voltar que as abas substituem: o logo no trilho do Escritor e o "← Campanhas" do Planejador.
  5. Itens da shell que dependem de etapas futuras (Arquivos, Recentes, Favoritos, Lixeira — 1.0-e; Perfil e Plano —
     1.0-f; busca universal — 1.1; Ajuda) ficam ocultos até existirem (regra 3).
- **Alternativas:** uma aba de documento por vez (abas viram só navegação); várias abas mantendo tudo na memória,
  inclusive o desfazer (exige reorganizar o estado do Escritor e do Planejador — grande e arriscado agora).
- **Volta atrás:** só interface; nenhum arquivo muda.

## ADR-019 — Visual limpo e moderno; 8 bits só na constelação
- **Estado:** direção aprovada (2026-12-03); protótipo aprovado no mesmo dia; aplicado em 5 passos no mesmo dia (ver `BACKLOG.md`).
- **Contexto:** o dono do produto quer trocar a estética do ADR-017 por um visual "clean, moderno, de banco,
  minimalista" (referências: painéis financeiros escuros com cartões grafite, fonte sem serifa, números grandes, cantos
  arredondados, ícones de linha, uma cor de destaque).
- **Decisões:**
  1. Fora do quadro da constelação, sai o estilo terminal (IBM Plex Mono, cantos retos, sombra dura, rótulos `/ …` e
     `[x]`, respostas `> …`): fonte sem serifa (Inter, já embutida), cantos arredondados, sombras suaves, ícones de linha.
  2. **Destaque continua verde-oliva.** Tema escuro quase preto com cartões grafite; **tema claro em branco e cinza bem
     claro** (sai o creme).
  3. **8 bits só no quadro da constelação** (o Cogito em pixel e os planetas). O resto da Início (Arquivos, Recentes,
     Favoritos) segue o visual novo; o logo pequeno da barra superior continua sendo o Cogito em pixel.
  4. Continuam: as cores escolhidas pelo usuário e os seletores de cor; o vermelho de perigo.
  5. Ordem: termina a 1.0-f; depois o protótipo; depois a troca, em passos pequenos com os testes de interface.
- **Natal (decidido em 2026-12-03):** as luzinhas ficam só dentro do quadro da constelação; fora dele, só o gorro no
  Cogito do logo.
- **Substitui:** no ADR-017, os itens 4 (estilo terminal) e 5 (creme no tema claro) fora da
  constelação. O mascote, a constelação e a paleta preto/branco/oliva continuam.
- **Volta atrás:** só interface; nenhum arquivo do usuário muda.

## ADR-020 — Moldura: abas à esquerda e áreas num balão no topo
- **Estado:** aprovada (2026-12-03), a partir do protótipo do ADR-019; aplicada no mesmo dia (passo 2 do visual novo).
- **Contexto:** o ADR-018 pôs as abas na barra superior e, nos documentos, um trilho fino com a navegação. O dono do
  produto quer as abas à esquerda e a navegação entre áreas no alto, centralizada, num balão de cantos arredondados.
- **Decisão:**
  1. **Barra superior:** o Cogito em pixel e o nome à esquerda; no centro, um **balão** (cantos totalmente
     arredondados) com as áreas — Início, Escrita, Quadro (1.1), Finanças (1.2), Imagens (1.3), RPG (se ligado) —,
     depois **Arquivos** (Recentes, Favoritos e Lixeira juntos) e **Configurações** como ícone; o tema à direita.
     O que ainda não existe aparece apagado, com a versão. A barra continua sendo a área de arrastar a janela.
  2. **Coluna à esquerda com as abas:** só os documentos abertos (livros e campanhas), cada um com ícone e `×`; a
     Início deixa de ser aba (está no balão). Na Início nenhuma aba fica destacada. Embaixo, o cartão da conta local.
  3. Sai o **trilho fino** do ADR-018 (item 3). Continuam as regras de abas do ADR-018 (gravar ao trocar e ao fechar,
     `Ctrl+Tab`, `Ctrl+W`) e a barra de status.
  4. Dentro de uma área, as seções viram um **controle segmentado** em balão abaixo do título (ex.: Finanças).
  5. As Configurações continuam numa janela por cima da tela.
- **Substitui:** no ADR-018, a posição das abas (item 1) e o trilho lateral (item 3).
- **Volta atrás:** só interface; nenhum arquivo do usuário muda.

## ADR-021 — Plano da 1.1 (Knowledge)
- **Estado:** aprovada (2026-12-04). Etapas em `ROADMAP.md` (1.1-a a 1.1-g).
- **Contexto:** a 1.0 foi publicada em 2026-12-03. A 1.1 traz o pilar Quadro e Memórias, a Escrita como editor
  geral, referências entre itens e busca universal, além das dívidas de segurança marcadas para ela.
- **Decisões:**
  1. **Ordem:** segurança e TipTap 3 (1.1-a); motor de quadro no Core (1.1-b); Memórias (1.1-c); Quadros (1.1-d);
     referências e busca universal (1.1-e); Escrita como editor geral (1.1-f); regressão e versão (1.1-g).
  2. **Arquivos novos em pastas novas** (nada existente muda de lugar, ADR-004): notas em
     `Documentos\COGITO\Memorias\<título>.md`, com id e etiquetas num cabeçalho YAML curto no topo; quadros em
     `Documentos\COGITO\Quadros\quadro-<id>\quadro.json`, com as imagens ao lado.
  3. **Quadros e campanhas continuam separados:** campanhas seguem em `Planejador\` e na extensão RPG; só o código do
     quadro passa a ser o mesmo.
  4. **Renomear uma nota atualiza os links:** os `[[Título antigo]]` das outras notas viram `[[Título novo]]`, com
     gravação atômica e `.bak`. O texto das notas continua legível fora do app (sem id dentro do link).
  5. **Escrita na 1.1:** documento de texto corrido, buscar e substituir, contagem de palavras, notas de rodapé e
     Markdown ida e volta. Ficam para depois: cabeçalho e rodapé, modelos, histórico de versões, EPUB e importar DOCX.
  6. **Finanças continuam na 1.2** (ADR-014).
- **Alternativas:** guardar o id no link (`[[Título|id]]`), que não reescreve arquivos mas deixa as notas menos
  legíveis; trazer Finanças para antes (muda a ordem do ADR-014).
- **Detalhes da 1.1-c, Memórias (aprovados em 2026-12-06):**
  1. O planeta e a área **Quadro e Memórias** acendem já na 1.1-c, só com as Memórias; os Quadros aparecem apagados,
     com "1.1", até a 1.1-d.
  2. A nota é escrita em **Markdown com pré-visualização** (texto com os símbolos e uma vista formatada, como o modo
     fonte do Obsidian): o `.md` fica exatamente como foi digitado. O editor visual depende do Markdown ida e volta (1.1-f).
  3. Nota criada fora do app (sem cabeçalho): o app a lê como está e só escreve o cabeçalho curto com o id quando ela é
     editada e gravada dentro do app.
- **Detalhes da 1.1-d, Quadros (aprovados em 2026-12-09):**
  1. **Cartão de nota ligado ao `.md`:** o cartão guarda só o id da nota e mostra o nome e o começo do texto, sempre
     atualizados; dois cliques abrem a nota. O texto existe num lugar só. Uma nota pode estar em vários quadros; nota
     excluída deixa o cartão com o aviso "nota não encontrada" (restaurar a nota o religa).
  2. **Cartões simples** continuam existindo, com o texto guardado no `quadro.json` (como um post-it). "Transformar em
     nota" cria o `.md` nas Memórias e troca o cartão por um cartão ligado a ela.
  3. **Painel "Notas"** à direita do quadro: lista com busca; arrastar para o quadro ou clicar para pôr no centro da
     tela; as notas que já estão no quadro aparecem marcadas.
  4. **`[[links]]` nos cartões simples levam às notas das Memórias** (abrem; se não existir, criam), como dentro das
     Memórias. Ligação entre cartões do mesmo quadro é com as setas.
- **Volta atrás:** cada etapa é um passo próprio; formatos novos só em pastas novas.
