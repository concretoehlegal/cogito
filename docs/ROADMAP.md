# Roadmap

Numeração (ADR-002): o Genesis começa na **1.0**. Desenvolvimento só para **Windows** por enquanto (ADR-007).
O estado detalhado de cada item fica em `BACKLOG.md`.

| Versão | Marco | Objetivo |
| --- | --- | --- |
| 0.17.0 | (publicada) | Último app "de RPG": Escritor, Planejador, Bestiário, sistema de regras editável |
| **1.0.0** | **Foundation** (publicada em 2026-12-03) | Infraestrutura do novo COGITO |
| 1.1 | Knowledge | Escrita (editor geral de documentos), Quadro e Memórias, referências internas, busca universal |
| 1.2 | Life | Finanças (após especificação própria) |
| 1.3 | Create | Editor de imagens e criação (após especificação e prova técnica), integração entre os pilares |
| 1.4 | Connect | Conta em produção, assinatura PRO, pagamentos, nuvem, sincronização, backups remotos, franquias, loja de extensões |
| 2.0 (provisório) | Lançamento comercial | Estabilidade, desempenho, segurança, documentação, instaladores, atualizações |
| depois | Expansão | Teams, colaboração em tempo real, administração, IA avançada, extensões, macOS/Linux, mobile |

## 1.0 — Foundation (concluída)
Entregas pequenas e verificáveis, nesta ordem. Todas feitas até 2026-12-03, inclusive o visual novo (ADR-019 e ADR-020) e a 1.0-g (versão 1.0.0).

| Etapa | Entrega |
| --- | --- |
| 1.0-a | Documentação permanente; testes de interface no repositório e no CI; linter |
| 1.0-b | Design System: tokens neutros (claro/escuro), componentes base; RPG e Natal isolados nos seus módulos |
| 1.0-b2 | Identidade (ADR-017): mascote Cogito, tela Início em constelação no lugar da tela inicial atual, paleta preto/branco/oliva e estilo terminal em todo o app, Natal em 8 bits, ícone do aplicativo |
| 1.0-c | Shell nova: barra superior com abas, barra lateral, painel direito recolhível, barra de status |
| 1.0-d | Registro de módulos e extensões: Escrita como módulo, RPG como primeira extensão (sob demanda, liga/desliga) |
| 1.0-e | Registro de objetos e serviço de arquivos: recentes, favoritos, duplicar, lixeira própria com restauração, cópia de segurança antes da 1.0 (renomear continua pelo título; `cogito://obj/<id>` passou para a 1.1) |
| 1.0-f | Configurações no Core (arquivo próprio, migradas do localStorage); interfaces de Conta e Planos, só locais |
| Visual novo | ADR-019 e ADR-020: visual limpo e moderno (Inter, cantos arredondados, sombras suaves, tema claro em branco e cinza), 8 bits e estilo terminal só no quadro da constelação; áreas num balão no alto e abas dos documentos numa coluna à esquerda |
| 1.0-g | Regressão completa; versão 1.0.0 (a página Início foi adiantada para a 1.0-b2) |

### Critérios de conclusão da 1.0
- Documentação permanente e `CLAUDE.md` em dia.
- Testes de interface versionados e rodando no CI, além dos de unidade.
- Shell nova operável pelo teclado, nos temas claro e escuro.
- Tela Início em constelação com o Cogito, e o visual do ADR-019 e a moldura do ADR-020 em todo o app, nos temas claro e escuro.
- Escrita como módulo e RPG como extensão; o RPG pode ser desligado sem afetar o resto.
- Bestiário removido sem perder dados (ADR-015).
- Todas as funções da 0.17 preservadas, exceto o Bestiário (regressão completa passando).
- Registro de objetos com ids estáveis cobrindo livros e campanhas, com recentes, favoritos, lixeira e restauração.
- Nenhum arquivo do usuário movido ou com formato alterado; cópia de segurança feita e verificada antes da primeira abertura.
- JS inicial menor que o da 0.17, com módulos carregados ao abrir.
- App abrindo e funcionando offline no Windows. (O instalador é compilado no Windows pelo GitHub Actions; a conferência
  à mão no Windows é feita pelo dono do produto com o instalador publicado.)
- Nenhuma função indisponível aparece como botão ativo.

## 1.1 — Knowledge (aprovada em 2026-12-04, ADR-021; em andamento)
Objetivo: o COGITO passa a servir para pensar e organizar qualquer assunto, não só livros e campanhas. Entregas pequenas
e verificáveis, nesta ordem; cada etapa termina com typecheck, lint, testes de unidade, build e todos os testes de
interface passando, e com `BACKLOG.md`, `CHANGELOG.md` e o manual em dia.

| Etapa | Entrega | Por quê nesta posição |
| --- | --- | --- |
| 1.1-a | **Segurança e base do editor**: TipTap 2 → 3 (ADR-006) sem mudar o `livro.json`; SVG dos livros servido com política própria (sem rodar código); aviso antes de abrir anexos executáveis e scripts; `npm audit` limpo nas dependências do app | Dívidas de segurança marcadas para a 1.1; o TipTap 3 vem antes de importar Markdown ou DOCX |
| 1.1-b | **Motor de quadro no Core**: o quadro infinito do Planejador (cartões, setas, molduras, textos, imagens, guias, zoom) sai de `src/planner` para um motor sem nada de RPG; o Planejador passa a usá-lo, sem mudar nada para o usuário | Base do pilar Quadro e Memórias; o RPG usa o mesmo quadro (ADR-016, item 3) |
| 1.1-c | **Memórias**: notas em Markdown, uma por arquivo `.md` legível na pasta do usuário; links `[[…]]` com sugestões, "citado por", etiquetas, lista com busca; entram em Recentes, Favoritos e Lixeira | Primeira metade do pilar; não depende do motor de quadro |
| 1.1-d | **Quadros**: quadros livres (sem fichas de RPG) com o motor da 1.1-b; uma nota pode virar cartão e o cartão abre a nota; planeta **Quadro e Memórias** acende na Início | Segunda metade do pilar |
| 1.1-e | **Referências e busca universal**: `cogito://obj/<id>` entre livros, notas, quadros e campanhas; renomear não quebra links; "citado por" entre tipos diferentes; busca em tudo (títulos e conteúdo) com `Ctrl+K` | Precisa de notas e quadros existindo para ter o que ligar e buscar |
| 1.1-f | **Escrita como editor geral**: **documento** de texto corrido (além do livro paginado); buscar e substituir; contagem de palavras; notas de rodapé; Markdown ida e volta (importação sanitizada); código da Escrita em `src/modules/writer` | Usa o TipTap 3 (1.1-a) e as referências (1.1-e) |
| 1.1-g | Regressão completa, documentação e versão 1.1.0 | — |

### Decisões (aprovadas em 2026-12-04, ADR-021)
1. **Ordem das etapas** acima (segurança primeiro; Quadro e Memórias antes da Escrita geral).
2. **Onde ficam os arquivos novos** (pastas novas, nada existente muda de lugar — ADR-004):
   notas em `Documentos\COGITO\Memorias\<título>.md`, com o id e as etiquetas num cabeçalho YAML curto no topo do
   arquivo; quadros em `Documentos\COGITO\Quadros\quadro-<id>\quadro.json` (imagens ao lado, como nas campanhas).
3. **Quadros e campanhas continuam separados**: campanhas seguem em `Planejador\` e no RPG; o que muda é só o código
   do quadro, que passa a ser o mesmo.
4. **Links ao renomear uma nota**: o app atualiza os `[[Título antigo]]` → `[[Título novo]]` nas outras notas que a
   citam, com gravação atômica e `.bak` (como o Obsidian). A alternativa é guardar o id no link (`[[Título|id]]`),
   que não precisa reescrever nada mas deixa o arquivo menos legível fora do app.
5. **Escopo da Escrita na 1.1**: documento corrido, buscar e substituir, contagem de palavras, notas de rodapé e
   Markdown. Ficam para depois: cabeçalho e rodapé, modelos, histórico de versões, EPUB e importar DOCX.
6. **Finanças continuam na 1.2** (o protótipo já tem as telas; a ordem do ADR-014 se mantém).

### Critérios de conclusão da 1.1
- TipTap 3, sem avisos de segurança do `npm audit` nas dependências do app; livros da 1.0 abrem iguais.
- Planejador idêntico para o usuário depois da troca do motor de quadro (regressão do RPG passando).
- Notas e quadros criados, abertos, renomeados, favoritados, apagados e restaurados; cada nota legível como `.md` fora
  do app.
- Links e "citado por" sobrevivendo a renomear; busca universal encontrando livros, notas, quadros e campanhas.
- Documento corrido com buscar e substituir, contagem de palavras, notas de rodapé e Markdown ida e volta.
- Nenhum arquivo da 1.0 movido ou com formato alterado sem migração descrita em `MIGRATION.md`.
- Pacote inicial do app no máximo uns 10 % maior que o da 1.0 (cada pilar carregado ao abrir).
