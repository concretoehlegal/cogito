# 📰 Novidades do COGITO

Todas as mudanças de cada versão. A mais nova fica no topo.
Para baixar, use a página de [Releases](../../releases).

## [1.1.0] — em desenvolvimento · Knowledge

### Novo
- **Memórias**: o planeta e a área **Quadro e Memórias** acenderam. Notas em Markdown, cada uma um arquivo `.md` na
  pasta `Documentos\COGITO\Memorias`, que também abre no Bloco de Notas. Escreva e veja formatado (`Ctrl+E`), ligue
  notas com `[[` (o app sugere os nomes), veja quem cita a nota no painel **Ligações**, use etiquetas e busque sem se
  preocupar com acentos. Renomear uma nota atualiza os links nas outras. As notas entram em Recentes, Favoritos,
  Lixeira e nas abas de documento.
- **Quadros**: quadros infinitos livres, ao lado das Memórias (seletor **Memórias / Quadros** na área). Ponha
  cartões, textos, caixas, molduras e imagens e ligue tudo com setas. Arraste uma nota do painel **Notas** (ou clique
  nela) e ela vira um cartão que mostra o título e o começo do texto; dois cliques abrem a nota. Cartões simples
  aceitam `[[links]]` para as notas e podem virar nota com **Transformar em nota**. Cada quadro é uma pasta em
  `Documentos\COGITO\Quadros` e entra em Recentes, Favoritos, Lixeira e nas abas de documento.

### Por dentro
- **Motor de quadro**: o quadro infinito do Planejador virou uma peça comum do app, usada pelos Quadros e pelo
  Planejador. Nada muda nas campanhas.
- **Editor atualizado** (TipTap 3): corrige um aviso de segurança do editor antigo e prepara a importação de
  documentos. Os livros abrem e são gravados exatamente como antes.
- **Anexos mais seguros**: abrir um anexo que roda um programa (`.exe`, `.bat`, scripts, atalhos, planilhas com macro…)
  agora pergunta antes, com **Não abrir** como padrão. Imagens e anexos não conseguem mais rodar código dentro do app.

## [1.0.0] — 2026-12-03 · Foundation (projeto Genesis)

Primeira etapa da transformação do COGITO numa ferramenta geral, com quatro pilares: **Escrita**, **Quadro e
Memórias**, **Finanças** e **Editor de imagens**. O COGITO deixa de ser um app de RPG.

### Removido
- **Bestiário**: o combate em turnos saiu do app, junto com os botões "Enfrentar no Bestiário" e "Caçar com esta
  ficha", o campo "No Bestiário" das cartas e as opções de crítico e armadura do editor do sistema (a aba Combate
  virou **Rolagens**). Nada se perde: a pasta `Bestiario` continua em `Documentos\COGITO` e as fichas guardam todos os
  valores. O Planejador de campanhas continua e vai virar uma extensão à parte.

### Novo
- **Tela Início em constelação**: o app sempre abre nela. O **Cogito**, o mascote — um olho em pixel art com
  bracinhos e perninhas, em verde-oliva —, fica no centro e segue o mouse com o olhar, pisca, aponta, sorri e pula ao
  abrir uma área, faz cara de dúvida e dorme se ninguém mexe. Cada área é um planeta: **Escrita** abre os livros,
  **RPG** as campanhas; **Quadro e Memórias**, **Finanças** e **Editor de imagens** aparecem apagados, com a versão em
  que chegam. Passar o mouse sobre um planeta mostra na barra de status o que ele abre, e a tecla **T** troca o tema.
  O Cogito também é o novo logo, no alto de todas as telas.

- **Nova moldura em todas as telas**: as áreas (Início, Escrita, RPG, Arquivos, Configurações e as que ainda vão
  chegar) num **balão centralizado no alto**; à esquerda, as **abas** dos livros e campanhas abertos, vários ao mesmo
  tempo; trocar de aba grava o documento atual; `×` fecha (grava antes); `Ctrl+Tab`, `Ctrl+Shift+Tab` e `Ctrl+W`; o
  painel da direita recolhe com o botão **Painel**
  ou `Ctrl+.`, no Escritor e no Planejador; o tema troca de qualquer lugar; a barra de status mostra se está salvo. Saem o botão do logo no
  Escritor e o "← Campanhas" do Planejador, que as abas substituem.

- **RPG como extensão**: liga e desliga em Configurações → Extensões. Quem já tem campanhas continua com ele ligado;
  instalações novas começam sem ele. Desligado, somem o planeta, a navegação, as abas de campanha e, no Escritor, os
  blocos de RPG, a tabela de rolagem e os dados — sem apagar nada.

- **Recentes e Favoritos**: em "/ Arquivos", livros e campanhas juntos; a estrela marca favoritos nos cartões de
  livro e nas linhas de campanha. Ficam guardados na própria pasta do COGITO (`.cogito`), sem mexer nos seus arquivos.

- **Lixeira do COGITO**: excluir um livro ou campanha agora vai para Arquivos → Lixeira, de onde dá para restaurar;
  esvaziar manda para a lixeira do Windows. **Duplicar** livros e campanhas (com imagens e anexos).

- **Conta e plano nas Configurações**: mostram o que é real hoje — uso local, sem conta, plano Free sem limite de
  livros, campanhas ou arquivos. Login e nuvem chegam na 1.4.
- **Preferências na sua pasta**: tema, sons, tamanho da interface, larguras dos painéis e outras escolhas ficam agora
  em `Documentos\COGITO\.cogito\configuracoes.json` e vão junto quando você copia a pasta. Na primeira abertura, o
  COGITO traz as preferências que você já tinha.
- **Cópia de segurança antes da 1.0**: na primeira abertura, o COGITO copia a pasta `Documentos\COGITO` inteira para
  `COGITO-copia-antes-da-1.0-<data>`, confere e avisa onde ficou. Nada é movido.

### Visual
- **Visual novo em todo o app**: limpo e moderno, com a fonte **Inter**, cantos arredondados e sombras
  suaves; tema escuro quase preto com cartões grafite, **tema claro em branco e cinza bem claro** (sai o creme) e o
  **verde-oliva** como único destaque. O estilo terminal e os 8 bits ficam só no quadro da constelação, na Início.
  O verde-limão saiu do Planejador. O vermelho continua só para perigo e erro. As cores que você escolhe para campanhas, fichas, cartas e
  livros não mudam, nem a aparência das páginas dos livros (e dos PDFs).
- O **Cogito** é o novo logo, também no Escritor e no ícone do aplicativo (janela, barra de tarefas e instalador).
- **Natal em 8 bits**: luzinhas de pixels, com brilho em degrau, só dentro do quadro da constelação, e um gorro em
  pixel art no Cogito do logo.
- **Página do repositório** nova, no visual da 1.0, com capturas novas.
- **Início mais limpa**: título da área, a constelação (o único lugar em estilo terminal e 8 bits) e o botão **Pasta
  dos dados**; a navegação lateral saiu (o balão do alto faz esse papel). **Arquivos** tem Recentes, Favoritos e
  Lixeira num seletor em balão.
- **Sem rótulos de terminal fora da constelação**: o painel da direita recolhe com o botão **Painel**; a barra de
  status responde em frases comuns ("Abrindo Escrita", "Finanças chega na versão 1.2") e as dicas da Início somem ao
  sair dela; campos, seletores e controles do RPG, dos dados e das Configurações com cantos arredondados.
- **Design System**: cores, raios, tipografia e espaçamento vêm de um conjunto único de tokens, nos temas claro e escuro.
- Botões com fundo liso; barra lateral do início sem degradês.
- **Enfeites de Natal** com três modos: **na época** (de 15 de novembro a 6 de janeiro, o padrão), **sempre** ou
  **desligados**. Quem tinha desligado continua com eles desligados.

### Corrigido
- No Escritor, com o zoom **Ajustado**, as páginas podiam ficar tremendo quando a barra de rolagem aparecia e sumia.

### Desenvolvimento
- Documentação permanente do projeto: visão do produto, arquitetura, roadmap, decisões, modelo de dados, migração,
  design system, módulos, segurança, monetização e backlog (`CLAUDE.md` e `docs/`).
- Testes de interface (Playwright controlando o Electron) agora no repositório: 12 roteiros cobrindo início, Escritor,
  Planejador, sistema de regras e enfeites (`npm run test:e2e`), e um job próprio no CI.
- Linter (oxlint) sem nenhum aviso, também no CI; código sem uso removido.
- O código do RPG (Planejador, sistema de regras, cartas) e o do Escritor (editor, exportação PDF e DOCX) viraram
  pacotes à parte, carregados só ao abrir uma campanha ou um livro: o app abre com 266 kB de JavaScript em vez de 1,55 MB.
- O teste de interface de fechar o app ficou estável: espera o campo do nome ganhar o foco antes de digitar.

## [0.17.0] — 2026-11-18 · Qualquer sistema

### Sistema de regras por campanha
- Cada campanha tem o **seu sistema de regras**, e tudo nele é editável: o nome, a sigla e o ícone de cada número,
  barra e texto da ficha; quem tem cada campo (personagem, NPC, criatura); se aparece na carta; o valor inicial (com
  um valor próprio para criaturas); as listas (Atributos, Perícias, Características, Salvamentos…) e os itens de cada
  uma, com ícone; os nomes dos tipos de ficha e de carta; e como o Bestiário resolve os ataques.
- **Modelos prontos** para começar: **COGITO**, **D&D 5ª edição**, **Call of Cthulhu 7ª edição**, **Ordem
  Paranormal**, **Daggerheart**, **Pathfinder 2ª edição** e **Em branco**. Escolha ao criar a campanha ou troque
  depois em **Editar sistema** (no painel da campanha ou de qualquer ficha). Dá para **copiar o sistema de outra
  campanha**.
- Trocar de sistema **não apaga nada**: valores já preenchidos continuam guardados, campos novos recebem o valor
  inicial e listas de mesmo nome levam os valores dos itens iguais.
- Em cada ficha, os itens das listas têm **nome, valor e ícone próprios**, e dá para somar ou tirar itens.
- Campanhas antigas abrem no sistema COGITO, com tudo no lugar.

### Bestiário em qualquer sistema
- Cada número tem uma **função**: Vida, Defesa (o alvo do ataque), Recurso (o que as cartas gastam: “2 PE”, “1 PM”),
  Armadura (desconta do dano), Ações por turno ou Movimento.
- **Três formas de acertar**: rolagem contra a defesa (D&D, Pathfinder, Ordem Paranormal, Daggerheart), **porcentagem**
  com 1d100 até a chance (Call of Cthulhu) ou acerto automático.
- **Críticos** à escolha: resultado máximo do dado, superar a defesa por 10 (Pathfinder), dados iguais (Daggerheart) ou
  extremo, até 1/5 da chance (Call of Cthulhu). A IA das criaturas calcula as chances com a mesma regra.
- A HUD, a carta, o registro e a tela de escolha usam os nomes e as siglas do sistema; cada lista da ficha vira uma
  seção do painel.

## [0.16.0] — 2026-11-18 · Edição “Pesadelos Antes do Natal” 🎄

### Natal
- **Luzinhas de Natal** no alto da janela e no cartão lateral da tela inicial, com **pisca-pisca clássico**: como os
  controladores de luz de Natal, o programa passa sozinho por **sequência** (uma luz corre pelo fio), **alternado**,
  **todas piscam**, **ondas**, **acende e apaga devagar**, **cintilante**, **combinação** e **acesas**, e recomeça.
  Em ⚙ dá para trocar por **Suave** (cintilar devagar) ou **Sempre acesas**.
- **Gorro de Papai Noel** no logo do COGITO, inclusive no ícone do aplicativo.
- Os enfeites podem ser desligados em ⚙ Configurações → **Enfeites de Natal**.

### Escritor
- **Ferramenta Mover** (botão "Mover" na barra ou `Ctrl+M`): arraste imagens e formas para **qualquer lugar da página**,
  por cima do texto, como no Photoshop. Segure **Shift** para encaixar nas **guias** (bordas e centro da página, margens
  e os outros elementos soltos); `Esc` sai da ferramenta. O botão **Livre** devolve o elemento ao texto.
- A posição livre vai igual para o **PDF** e para o **DOCX** (no Word, como imagem flutuante).
- **Contador de páginas** no centro, embaixo da página: "3 / 12". Em ⚙ escolha o formato: só o número, contador
  (padrão) ou por extenso ("Página 3 de 12"). Vale também no PDF e no DOCX.
- `Ctrl+Home` e `Ctrl+End` levam ao começo e ao fim do texto mesmo com uma forma ou imagem selecionada.

### Planejador de Campanhas
- **Setas e linhas estilo Miro**: puxe uma ligação de **qualquer um dos 4 lados** da ficha. Escolha o formato (**reta**,
  **curva** ou **cotovelo**), o traço (**sólido**, **tracejado** ou **pontilhado**), a **ponta** de cada lado (nenhuma,
  seta, triângulo, círculo, losango ou barra), a espessura e os lados de saída e chegada. Há **8 estilos prontos**
  (Linha, Seta, Curva, Fluxo, Mão dupla, Pista, Segredo, Rompido) e o último estilo usado vale para as próximas.
- **Ferramenta Texto** (`T`): clique no quadro e escreva um texto solto, sem caixa.
- **Ferramenta Caixa de texto** (`B`): clique e escreva dentro de uma caixa. Tamanho, alinhamento, negrito, itálico e cor
  no painel da direita.
- **Ferramenta Mover** (`V`): arrastar com **Shift** encaixa nas **guias** de alinhamento das outras fichas;
  Shift + clique sem arrastar soma à seleção. As setas do teclado empurram a seleção (com Shift, de 10 em 10).
- **Barras laterais ajustáveis**: arraste a borda das barras da esquerda e da direita (duplo clique restaura).
- **Cartas mais sóbrias** no quadro: tons cinza, um filete discreto de cor por tipo e **ícones em tudo** (Vida,
  Resiliência, Defesa, Alma, Dano, cada atributo e cada capacidade).
- **Carta de chefe larga**: o chefe ocupa o espaço de duas cartas lado a lado, com a arte maior à esquerda e os números e
  habilidades à direita.

### Outros
- Novos ícones para texto, caixa de texto e conversa.
- Página do projeto no GitHub refeita para a edição de Natal, com botões que baixam direto o instalador ou a
  versão portátil mais recente.
- As luzinhas são leves: só a opacidade de 4 camadas muda, sem pesar no editor. Com "reduzir movimento" do Windows ligado, ficam acesas.

## [0.15.0] — 2026-11-18

### Bestiário: HUD nova
- **Painel da ficha** à esquerda com seções de ícone verde: Habilidades de Origem, Habilidades, Itens, Atributos e Capacidades.
- **Inimigo na mira** no alto, com retrato, PV e PA (ou Defesa e Resiliência, quando a criatura não tem Alma).
- **Nome do caçador** com o subtítulo, **Defesa** e **Ações** no canto de cima.
- **Atalhos numerados** embaixo, uma caixa por ação, com recarga, usos e custo.
- **O que você faz?** em linha, com o **Histórico de Ações** logo abaixo.
- **PV, PA e o cartão do Instrumento** no canto de baixo, à direita; clique na arma para usá-la.
- Cartas das criaturas maiores sobre a mesa; tudo se ajusta a telas menores (como 1366 × 768).

### Fundos do Bestiário
- Escolha o fundo da mesa: **mesa do investigador**, **mesa de ritual**, **preto**, **cinza escuro**, **branco** ou
  **uma imagem sua** (copiada para `Documentos\COGITO\Bestiario\fundos`).
- Nos fundos lisos e na imagem, o **círculo de runas** pode ser ligado ou desligado; a imagem pode ser **escurecida**
  para a HUD ficar legível.
- O seletor fica no botão **Fundo**, no alto da tela de combate, e na preparação do confronto. A escolha fica salva.

### Fichas de personagem
- Campos novos: **Origem**, **Nível**, **Filiação** e **Clichê**, mostrados na ficha completa; o Clichê aparece sob o nome
  na HUD quando não há subtítulo.
- **Ações de combate** e **Ações de movimento** por turno. O Bestiário respeita as ações de combate: com 2, o caçador age
  duas vezes antes das criaturas; a HUD mostra quantas restam (ex.: 1/2) e as de movimento.
- A Vida dos personagens passa a se chamar **Vitalidade (PV)**; a ficha completa mostra seis números (Vitalidade,
  Resiliência, Defesa, Alma e as duas ações).

### Outros
- A versão do COGITO aparece no rodapé das Configurações.
- Novos ícones: **Maleta**, **Presas** e o novo símbolo da **Resiliência** (escudo com aura), que substitui a armadura nas cartas e no Bestiário.
- O registro não repete mais "caiu" quando o caçador cai.

## [0.14.0] — 2026-11-18

### Bestiário: a Caçada ganhou cara nova
- **Mesa de investigador ao fundo**, vista de cima: madeira com moldura, abajur verde, cinzeiro com fumaça, copo,
  caneca, telefone de disco, arquivo de fichas, fotos presas com clipe, caderno, pasta de caso e um papel com sigilo.
  No meio, um **círculo de runas** que brilha em laranja na sua vez e em vermelho na vez das criaturas.
- **Nova HUD do jogador**:
  - painel à esquerda com **Habilidades de Origem, Habilidades, Itens, Atributos e Capacidades**, com a tecla de
    cada ação e a recarga;
  - retrato quadrado no alto e, ao lado, o nome com o subtítulo, barras grandes de **PV** e **PA**, Defesa,
    Resiliência, Ações do turno e quem está na mira;
  - **"O que você faz?"** no centro, embaixo, com o **Histórico de Ações** logo abaixo;
  - **Instrumento** (a arma em mãos) no canto, com melhorias, dano, ações para recarga e alcance; clique para usar.
- A tela se ajusta a janelas menores (por exemplo 1366 × 768).

### Fichas
- **Capacidades** (perícias com valor, como Investigação 60), editáveis no painel do quadro e mostradas na ficha completa.
- Cartas de habilidade podem ser marcadas como **Habilidade de origem**.

### Correções
- A faixa de narração não repete mais o nome de quem age.

## 0.13.0 — 2026-11-17

- **Cartas com nova paleta** de 10 pares de cor (tom escuro no corpo, tom vivo no destaque). Jogadores, NPCs,
  criaturas e chefes têm pares próprios; cartas de equipamento, habilidade e poder oculto também, e o par pode ser
  escolhido no editor da carta.
- **Ficha completa** nos cinzas do sistema, com verde-limão no destaque.
- Primeira versão do **Bestiário como mesa de ritual**: caixa de ação no centro e histórico em balões.
- Correção: os números de dano e cura voltaram a subir animados.

## 0.12.0 — 2026-11-17

- **Visual novo em todo o sistema**: paleta cinza com destaque **verde-limão fluorescente**; o logo brilha ao passar o mouse.
- Tela inicial com **barra lateral** (Escritor, Planejador de Campanhas, Bestiário, Configurações, pasta dos dados).
- **Painel de campanhas**: números do total, campanhas abertas por último, ordenar, buscar, lista e detalhe com foto.
- **Notas do quadro no estilo Obsidian Canvas**, com Markdown (títulos, negrito, itálico, listas, citação) e imagem com legenda.
- **Ficha completa** aberta com dois cliques numa carta de personagem.

## 0.11.1 — 2026-11-17

- Cartas de personagem com visual mais limpo e cores menos chamativas.

## 0.11.0 — 2026-11-17

- **Planejador de Campanhas**: campanhas locais com ícone, cor, nome, descrição e foto; quadro infinito com
  personagens, NPCs, inimigos, locais, itens, facções, sessões, notas, imagens e molduras; ligações com legenda;
  links `[[Nome]]`; busca; desfazer e refazer; salvamento automático com cópias.
- O **Bestiário** passa a usar as fichas dos quadros do Planejador.
- Removida toda a parte online (mesas, site dos jogadores, link público). O COGITO não acessa mais a internet.

## Versões anteriores (até 0.10)

- **Escritor**: livros em páginas A4 e A3, capítulos, sumário automático, tabelas com fórmulas, tabelas de rolagem,
  formas com contorno de texto, blocos de RPG, imagens, corretor ortográfico, biblioteca de PDFs, anexos, rolador
  de dados, exportação em PDF e DOCX, salvamento automático e backups.
- Primeiras versões do **Bestiário** (combate em turnos com IA agressiva e o quadro "O que você faz?") e das
  cartas de personagem.
- Mesas de jogo online (removidas na 0.11.0).

[0.15.0]: ../../releases/tag/v0.15.0
[0.14.0]: ../../releases/tag/v0.14.0
