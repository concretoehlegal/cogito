# Design System

Objetivo: aparência minimalista, madura e profissional, com o conteúdo em primeiro plano. Referências conceituais: a
sobriedade de editores de conhecimento e a consistência de apps desktop profissionais — sem copiar interfaces.

## Visual (ADR-019 e ADR-020, aprovados em 2026-12-03) — em aplicação
Vale sobre tudo o que está abaixo, inclusive a identidade do ADR-017, fora do quadro da constelação.
- **Limpo e moderno**: fonte **Inter** (embutida) na interface; cantos arredondados (`--radius-s` 6, `-m` 8, `-l` 12,
  `-xl` 16, `--radius-pill` 999 nos balões); sombras suaves; ícones de linha; sem rótulos `[x]`, `/ …` e `> …`.
- **Paleta** (só preto, branco, cinzas e verde-oliva):

  | Papel | Tema escuro | Tema claro |
  | --- | --- | --- |
  | Fundo (`--surface-0`) | `#0a0a0b` | `#f3f3f1` |
  | Painel (`--surface-1`) | `#0d0d0f` | `#fafaf9` |
  | Cartão (`--surface-2`) / item (`--surface-3`) | `#141416` / `#1c1c1f` | `#ffffff` / `#f0f0ed` |
  | Texto principal / secundário / apagado | `#f2f2ef` / `#a1a1a7` / `#7f7f86` | `#121213` / `#5d5d64` / `#74747b` |
  | Linha discreta / forte | `#26262b` / `#35353b` | `#e2e2de` / `#cfcfca` |
  | Destaque (oliva) / fundo suave | `#a3ae5e` / 14 % | `#5f6b28` / 10 % |

- **8 bits e estilo terminal só no quadro da constelação** (IBM Plex Mono, planetas e Cogito em pixel, sombra dura
  `--shadow-hard`); o logo pequeno da barra superior continua sendo o Cogito em pixel.
- **Moldura** (ADR-020): áreas num balão centralizado no alto; abas dos documentos numa coluna à esquerda.
- **Barra de status**: frases comuns, de uma vez ("Abrindo Escrita"); dicas de uma tela (`hint`) somem ao sair dela.
- Protótipo de referência: artefato "COGITO — visual novo (ADR-019)".

## Identidade (ADR-017, aprovada em 2026-12-02)
Histórico: no que conflitar com a seção acima, vale a de cima.
- **Estilo terminal minimalista**: interface em **IBM Plex Mono**; rótulos em maiúsculas com "/" (`/ NAVEGAÇÃO`,
  `INÍCIO / CONSTELAÇÃO`); atalhos entre colchetes (`[~] Início`, `[T] Tema`); cantos retos; grade pontilhada nos
  quadros; ligações tracejadas em ângulo reto; cartões com faixa no topo, borda fina e sombra dura deslocada (sem
  desfoque); item ativo em contraste invertido; barra de status com respostas em forma de prompt (`> …`).
- **Paleta da base estrutural** — só preto, branco e variações, mais verde-oliva:

  | Papel | Tema escuro | Tema claro |
  | --- | --- | --- |
  | Fundo | `#0a0a0a` | `#ebe6d3` (creme) |
  | Painel / quadro | `#0d0d0d` | `#efeadb` |
  | Cartão | `#0b0b0b` | `#f4f0e3` |
  | Texto principal / secundário / apagado | `#f0f0f0` / `#a0a0a0` / `#5e5e5e` | `#191915` / `#5c5848` / `#948e7a` |
  | Linha discreta / forte (`--line-1` / `--line-2`) | `#2a2a2a` / `#3a3a3a` | `#cdc6af` / `#b2ab93` |
  | Faixa dos cartões da Início / sombra dura (`--shadow-hard`) | `#575757` / `#262626` | `#8e8878` / `#cbc4ad` |
  | Destaque (oliva) | `#a3ae5e` | `#5f6b28` |
  | Cogito (oliva, igual nos dois temas) | `#7b8a3b` | `#7b8a3b` |

- Os tokens em `src/design/tokens.css` já têm esses valores (1.0-b2, parte 4a): superfícies `--surface-0…4`, texto
  `--text-1…3`, destaque `--accent` (oliva), raios zerados e `--shadow-2` dura.
- **Exceções**: cores escolhidas pelo usuário (campanhas, fichas, cartas, livros) e os seletores de cor ficam como
  estão; a **arte das peças de RPG** (cartas de personagem por tipo, cartas de item e habilidade, raridade) e a
  aparência das **páginas do livro** (`page.css`, igual no PDF) também; o Planejador continua sempre escuro (tema
  noir, agora com os tokens escuros do ADR-017); o **vermelho** continua indicando perigo e erro; o tema de **Natal** continua, desenhado em 8 bits (desde o ADR-019, as luzinhas só dentro do quadro da constelação; fora dele, só o gorro no logo).
- **Cogito**: mascote e logo; olho em pixel art chapada com bracinhos e perninhas, desenhado em código. Animações em
  passos de pixel; com "reduzir movimento", param (o olhar continua seguindo o mouse).
- **Ícone do aplicativo**: o Cogito em pixels inteiros num quadrado escuro de cantos retos (`build/icon.*`), gerado
  por `npm run icons` (`scripts/icons.mjs`) do mesmo desenho do app; em 16 e 32 px, sem os bracinhos.
- **Tela Início**: constelação dos pilares em volta do Cogito; planetas em pixel art de 1 bit; o que não existe ainda
  aparece apagado com "Em breve / versão".

## Situação atual (auditoria 0.17)
- Já existem tokens CSS em `src/styles/app.css` (`--bg`, `--card`, `--card-2`, `--raised`, `--field`, `--border`,
  `--border-strong`, `--text`, `--muted`, `--faint`, `--brand*`, `--accent*`, `--lime*`, `--danger*`, `--ok`, `--warn`,
  `--shadow`, `--lift`, `--radius`, famílias `--f-*`), com tema claro e escuro.
- Problemas: cores escritas direto no CSS (≈ 51 em `app.css`, 155 em `planner.css`, 169 em `hunt.css`, 67 em
  `game.css`); raios variados (6 a 12 px sem escala); a cor de destaque verde-limão e a estética noir/RPG e de Natal
  estão no CSS principal.

## Princípios
- Cores neutras predominam; **um** destaque, usado com moderação (seleção, foco, ação principal).
- Temas claro e escuro com contraste adequado (meta: WCAG AA para texto).
- Tipografia legível: **Inter** na interface; fontes de conteúdo escolhidas pelo usuário no documento.
- Ícones de linha consistentes (lucide) na interface; ícones ilustrados só dentro dos módulos que precisam (RPG).
- Bordas discretas, raios pequenos e uniformes, sombras leves, animações curtas e funcionais.
- Estados sempre previstos: foco visível, desabilitado, carregando, erro, vazio.
- Evitar: gradientes e vidro exagerados, excesso de cartões, raios grandes, emojis como ícones, estética gamer/medieval
  na interface principal, menus complexos.

## Implementado na 1.0-b
- `src/design/tokens.css`: superfícies, linhas, texto, destaque (`--accent`, `--accent-fill` para a ação principal),
  estados, espaçamento, raios, tipografia, elevação e movimento, nos temas claro e escuro.
- Os nomes antigos (`--bg`, `--card`, `--brand`…) viraram apelidos dos tokens novos em `src/styles/app.css`.
- Escopo de módulo: `:root[data-module='rpg']` redefine só o destaque (verde-limão e brilho); o atributo é ligado pela
  interface quando o Planejador está aberto (`src/App.tsx`).
- `src/design/components.css`: botões, botões de ícone, links, caixas de marcação e seletores, com raios da escala e
  fundo liso (sem degradê).
- `src/design/seasonal.css`: enfeites de Natal fora do CSS principal; modo automático pela época (15/11 a 6/1),
  sempre ou desligados (`src/lib/season.ts`).
- Destaque da interface principal: azul-lavanda (ADR-013, substituído pelo verde-oliva do ADR-017).

## Tokens (`src/design/tokens.css`)
| Grupo | Tokens |
| --- | --- |
| Superfícies | `--surface-0` (fundo da janela), `--surface-1` (painéis), `--surface-2` (elevado), `--surface-field` |
| Texto | `--text-1` (principal), `--text-2` (secundário), `--text-3` (apagado), `--text-on-accent` |
| Linhas | `--line-1` (discreta), `--line-2` (forte) |
| Destaque | `--accent`, `--accent-hover`, `--accent-soft`, `--focus-ring` |
| Estados | `--ok`, `--warn`, `--danger` (+ `-soft`) |
| Espaçamento | escala de 4 px: `--space-1` (4) … `--space-8` (32) |
| Raios | `--radius-s` (6), `--radius-m` (8), `--radius-l` (12), `--radius-xl` (16), `--radius-pill` (999) |
| Tipografia | `--font-ui`, `--font-mono`; tamanhos `--text-xs` (11) … `--text-xl` (20) |
| Elevação | `--shadow-1`, `--shadow-2` |
| Movimento | `--ease`, `--dur-fast` (120 ms), `--dur` (180 ms); `prefers-reduced-motion` respeitado |

Os tokens atuais (`--bg`, `--card`…) continuam existindo como apelidos durante a transição, para não quebrar telas.
Cores próprias de módulo ou extensão (RPG, Finanças) ficam em tokens com prefixo do módulo, no CSS do módulo.

## Componentes base (consolidar os existentes em `src/design`)
Botão (primário, padrão, fantasma, perigo), botão de ícone, campo, seleção, caixa de marcação, controle segmentado,
abas, menu, diálogo (`Modal` atual), aviso (toast atual), dica, painel redimensionável (`ResizeHandle` atual), lista,
estado vazio, indicador de carregamento, seletor de ícones (`IconPicker`).

## Estrutura da janela (1.0-c, ADR-018; ADR-020)
Feito: barra superior (Cogito; balão centralizado com as áreas, Arquivos e Configurações; tema; área de arrastar com
espaço para os botões do Windows), coluna das abas dos documentos à esquerda com a conta local embaixo, barra de status
(sistema local, salvamento do documento, resposta da última ação, versão) — `src/core/Shell.tsx` —
e painel direito recolhível com o mesmo botão ("Painel", com ícone) e atalho (`Ctrl+.`) — `src/core/PanelToggle.tsx`. Planejado abaixo; o que
depende de etapas futuras fica oculto até existir.
Barra superior (marca, abas abertas, navegação, busca universal, ações, controles da janela) · barra lateral esquerda
(Início, Arquivos, Recentes, Favoritos, Lixeira; ferramentas; Configurações, Perfil, Plano, Ajuda) · área central ·
painel direito contextual recolhível · barra de status (salvamento, offline/online, informações do módulo).
