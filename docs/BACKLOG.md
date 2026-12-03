# Backlog

Estados: **planejado** → **em andamento** → **implementado** (código pronto) → **testado** (testes automatizados
passando) → **concluído** (testado, documentado e entregue). Atualize a cada passo.

## 1.0 — Foundation
| Item | Estado | Observações |
| --- | --- | --- |
| Auditoria técnica do repositório | concluído | 2026-11-25; resumo em `ARCHITECTURE.md`, riscos em `SECURITY.md` |
| Decisões aprovadas registradas | concluído | `DECISIONS.md` (ADR-001 a ADR-020; parte do ADR-014 aguarda confirmação; ADR-013 substituída pelo ADR-017) |
| Documentação permanente (`CLAUDE.md`, `docs/`) | concluído | 1.0-a |
| Testes de interface no repositório (`tests/e2e`) | testado | 1.0-a; 18 roteiros na 1.0-e (12 na 1.0-b2); `npm run test:e2e` |
| Testes de interface no CI | concluído | 1.0-a; job `interface` (ubuntu + xvfb + poppler) passando no PR concretoehlegal/cogito#1 |
| Linter (oxlint, zero avisos) | concluído | 1.0-a (ADR-005b); 27 avisos iniciais corrigidos (código morto e estilo) |
| Design System: tokens e componentes base | testado | 1.0-b; tokens, apelidos dos nomes antigos, botões; campos/menus/diálogos migram com a shell (1.0-c) |
| Foco generalista: quatro pilares registrados | concluído | 2026-11-26; `PRODUCT_VISION.md`, `MODULES.md`, `ROADMAP.md` (ADR-014) |
| Bestiário removido, dados preservados | testado | 2026-11-26 (ADR-015); 34 testes de unidade, 11 roteiros de interface |
| RPG e Natal isolados do CSS principal | testado | 1.0-b; verde só em `data-module=rpg`; Natal em `seasonal.css` com modo automático (ADR-010, ADR-013) |
| Identidade (ADR-017): decisões e documentação | concluído | 1.0-b2; 2026-12-02; `DECISIONS.md`, `ROADMAP.md`, `MODULES.md`, `DESIGN_SYSTEM.md`, `MIGRATION.md` |
| Mascote Cogito (componente animado, desenhado em código) | testado | 1.0-b2; `src/lib/cogito.ts` (6 testes de unidade) e `src/components/Cogito.tsx`; na Início e como logo (roteiro `inicio-constelacao`) |
| Tela Início em constelação no lugar da tela inicial atual | testado | 1.0-b2; `src/components/Home.tsx`, `Constellation.tsx`, `home.css`, `src/lib/constellation.ts` (6 testes de unidade); roteiro `inicio-constelacao` (21 verificações); o app sempre abre na Início |
| Paleta preto/branco/oliva e estilo terminal em todo o app | testado | 1.0-b2; cores escolhidas pelo usuário e seletores de cor mantidos; vermelho de perigo mantido; RPG sem verde-limão. **4a testado**: tokens (paleta, IBM Plex Mono, cantos retos, sombra dura), botões base, verde-limão → oliva, barra lateral antiga removida. **4b testado**: moldura do Escritor, listas e diálogos (`app.css`) com cantos retos, sem sombras internas nem degradês, guias e destaques em oliva; controle segmentado reto. `page.css` não muda: é a aparência das páginas do livro (conteúdo do usuário, igual no PDF). **4c testado**: Planejador e RPG (`planner.css`, `game.css`, `dice.css`) sem verde-limão nem brilhos, cantos retos, tema noir com os tokens escuros do ADR-017, dado máximo em oliva; a arte das cartas (personagem, item, raridade) e as cores das fichas ficam. **4d testado**: Natal em 8 bits |
| Enfeites de Natal em 8 bits/terminal | testado | 1.0-b2 (ADR-010); fio em escada, lâmpadas em blocos, brilho em degrau sem desfoque, gorro em pixel art no Cogito do logo; roteiro `enfeites-natal` |
| Ícone do aplicativo com o Cogito | implementado | 1.0-b2; `build/icon.svg/png/ico` gerados por `scripts/icons.mjs` (`npm run icons`) a partir de `src/lib/cogito.ts`; ícone da janela conferido nos testes de interface; o instalador (`npm run dist`) não foi gerado neste ambiente Linux |
| Shell 1: moldura comum — barra superior (Cogito, abas, tema, área de arrastar) e barra de status | testado | 1.0-c (ADR-018); `src/core/Shell.tsx`, `status.ts`, `shell.css`; abas Início + documento aberto; roteiro `shell` (14 verificações) |
| Shell 2: várias abas de documento (trocar grava e reabre; Ctrl+Tab, Ctrl+W) | testado | 1.0-c (ADR-018); `src/docTabs.ts`; ir à Início deixa a aba aberta e mostra a lista daquele tipo; aba de livro apagado some; abas não são lembradas ao reabrir o app; roteiro `shell` |
| Shell 3: barra lateral em trilho fino nas telas de documento | testado | 1.0-c (ADR-018); `ShellRail` em `src/core/Shell.tsx` (itens montados pelo `App`); 44 px com as teclas, `[»]` expande por cima com os nomes, `Esc` recolhe; áreas futuras só avisam; não aparece na Início; roteiro `shell` |
| Shell 4: painel direito recolhível igual no Escritor e no Planejador; revisão pelo teclado nos dois temas | testado | 1.0-c (ADR-018); `src/core/PanelToggle.tsx`: `[»]`/`[«]` e `Ctrl+.` nos dois; o Escritor reabre na última aba do painel, o Planejador lembra se ficou recolhido; roteiro `teclado-temas` (Tab alcança abas, tema, navegação e planetas com foco visível; tema claro) |
| Registro de módulos e extensões (manifestos) | testado | 1.0-d (ADR-016); `src/core/modules.ts` (id, nomes, tecla, pilar ou extensão, versão em que chega, o que oferece, permissões); Início, navegação e trilho leem dele; constelação com 4 ou 5 planetas; 4 testes novos (`tests/modules.test.ts`, `tests/constellation.test.ts`) |
| Escrita carregada sob demanda (editor TipTap, exportação PDF/DOCX) | testado | 1.0-d; a tela do Escritor é um pacote à parte (1.143,1 kB), carregado ao abrir um livro; pacote inicial 1.411,2 kB → 265,9 kB; roteiro `shell` confere |
| Escrita: mover o código para `src/modules/writer` | planejado | só organização de pastas (nada muda para o usuário); fazer quando o pilar crescer na 1.1 |
| Carregamento do RPG sob demanda (pacote separado) | testado | 1.0-d (ADR-016); `src/rpgBridge.ts` é tudo do RPG no pacote principal; Planejador, lista de campanhas e estado em pacotes à parte (54,6 + 77,6 + 12,2 kB), carregados ao abrir a lista ou uma campanha; pacote principal de 1.551,5 kB → 1.411,2 kB (−9%); roteiro `rpg-extensao` confere que não carrega na Início |
| RPG como extensão, liga/desliga nas Configurações | testado | 1.0-d (ADR-016); Configurações → Extensões; padrão pela pasta `Planejador` na primeira abertura; desligado some da Início, navegação, trilho, abas e das partes de RPG do Escritor; nada é apagado; roteiro `rpg-extensao` (12 verificações) |
| Registro de objetos (`.cogito/indice.json`) e serviço de arquivos | testado | 1.0-e; `electron/core/workspace.cjs`: varre `Livros/` e `Planejador/` (lê o `.bak` de um ilegível), índice refeito a cada listagem, favoritos e aberturas em `.cogito/estado.json` (atômico, com `.bak`); pedidos `objects:list`, `objects:favorite`, `objects:touch`; testes de unidade em `tests/workspace.test.ts`; telas: "/ Arquivos" e `[x] Lixeira` (linhas abaixo) |
| Recentes e favoritos (livros e campanhas juntos) | testado | 1.0-e; seção "/ Arquivos" na Início e no trilho (`[@]`, `[+]`); estrela nos cartões de livro e nas linhas de campanha (`src/core/FavStar.tsx`); abrir registra o acesso; campanhas só com o RPG ligado; roteiro `arquivos` (11 verificações) |
| Lixeira própria com restauração; duplicar livros e campanhas | testado | 1.0-e; excluir move para `Lixeira/<id>-<data>` com ficha ao lado; `[x] Lixeira` restaura (mesmo id) e esvazia para a lixeira do sistema; itens antigos da pasta reconhecidos; duplicar com id novo e "(cópia)", imagens apontando para a cópia, sem backups; 4 testes de unidade e roteiro `lixeira` (12 verificações) |
| Referências `cogito://obj/<id>` | planejado | 1.1 (decidido em 2026-12-03: entra quando houver links entre documentos; o registro já abre por id) |
| Cópia de segurança antes da primeira abertura da 1.0 | testado | 1.0-e (ADR-004); `electron/core/backup10.cjs`: cópia completa para `COGITO-copia-antes-da-1.0-<data>` ao lado da pasta de dados, conferida (arquivos e bytes), uma vez só; sem espaço avisa e tenta de novo; `.cogito` fica de fora; 5 testes de unidade e roteiro `copia-1.0` (9 verificações) |
| Configurações em arquivo (migradas do localStorage) | testado | 1.0-f (decidido em 2026-12-03: `.cogito/configuracoes.json` na pasta de dados; só as preferências migram). **Passo 1 testado**: `electron/core/settings.cjs` (atômico com `.bak`, versão, chaves desconhecidas mantidas, arquivo ilegível guardado à parte, até 1 MB), leitura síncrona ao abrir pela ponte (`settingsInitial`), `settings:set`, `settings:migrate` (uma vez só); 5 testes de unidade. **Passo 2 testado**: `src/core/settings.ts` (`getSetting`, `setSetting` juntando mudanças por 250 ms, `flushSettings` ao fechar e recarregar); tema, preferências, modo de página, zoom, aba do painel e estilo das ligações saem do localStorage; histórico de rolagens e página dos PDFs ficam lá (estado de uso); 1 teste de unidade e roteiro `configuracoes` (12 verificações); os roteiros que mexiam no localStorage passam a usar o arquivo |
| Interfaces locais de Conta e Planos (sem rede) | testado | 1.0-f (ADR-012); `src/core/plans.ts` (planos em configuração; só recursos remotos dependem de plano), `entitlements.ts` (`can`, `remaining`; só assinatura ativa libera o remoto), `account.ts` (conta local, sem login); seção "Conta" nas Configurações com o estado real e sem botões; sem perfil (decidido em 2026-12-03); 3 testes de unidade e 2 verificações no roteiro `configuracoes` |
| Visual novo (ADR-019): limpo, moderno, de banco; 8 bits só na constelação | em andamento | protótipo aprovado em 2026-12-03. **Passo 1 testado**: tokens com a paleta nova (quase preto e grafite; claro em branco e cinza bem claro), Inter na interface, raios de 6 a 16 px e sombras suaves; cantos arredondados no Escritor, diálogos e Planejador (as peças do quadro e a ficha de RPG ficam como estão); a Início continua em fonte monoespaçada até o passo 3; 3 verificações novas ou ajustadas nos roteiros `inicio-constelacao` e `teclado-temas`. **Passo 2 testado** (linha abaixo). Próximos: 3) Início; 4) Escritor, Planejador e Configurações sem os rótulos de terminal; 5) documentação e regressão |
| Moldura nova (ADR-020): abas à esquerda, áreas num balão no topo | testado | passo 2 do visual novo: `src/core/Shell.tsx` com o balão das áreas (Início, módulos visíveis com os futuros apagados, Arquivos, Configurações em ícone), coluna "Abertos" só com os documentos e o cartão da conta local, tema em ícone; sai o trilho fino; a Início do balão vai direto à constelação; em janelas estreitas, balão e coluna só com ícones. Corrigido de passagem: no zoom "Ajustado", as páginas tremiam quando a barra de rolagem aparecia e sumia (agora o espaço dela fica reservado). Roteiro `shell` reescrito (30 verificações); `arquivos`, `lixeira`, `rpg-extensao`, `teclado-temas`, `inicio-constelacao`, `escritor-selecao` e `planejador-ferramentas` ajustados à moldura nova |
| Versão 1.0.0 publicada | planejado | 1.0-g |

## Dívidas técnicas conhecidas
| Item | Estado | Quando |
| --- | --- | --- |
| TipTap 2 → 3 (aviso de segurança) | planejado | 1.1 (ADR-006) |
| `store.ts` concentra o estado do Escritor | planejado | 1.0-d/1.1 (dividir ao virar módulo Writer) |
| Links `[[Título]]` dependem do título | planejado | 1.0-e/1.1 (resolver para id) |
| SVG servido na origem do app | planejado | 1.1 |
| Aviso antes de abrir anexos executáveis | planejado | 1.1 |
| Menu de aplicativo no macOS | planejado | porte (ADR-007) |

## Depois da 1.0
Ver `ROADMAP.md`: Escrita + Quadro e Memórias (1.1), Finanças (1.2), Editor de imagens (1.3), Connect e loja de
extensões (1.4), lançamento comercial (2.0 provisório).
Extensão RPG (sem versão): regra de acerto e Resiliência do sistema COGITO (perguntadas ao dono do produto); gerador
de personagens e criaturas a partir do sistema de regras (relatório entregue em 2026-11-18).
