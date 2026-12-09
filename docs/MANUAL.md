# Manual do COGITO

> Guia completo de uso. Para baixar o aplicativo, veja a [página principal](../README.md) ou as [Releases](../../../releases/latest).

Aplicativo para **Windows** com duas áreas que já funcionam, abertas a partir da tela **Início**:

- **Escritor (local, offline)**: escrever, diagramar e exportar livros de RPG, com biblioteca de PDFs de consulta.
  Nada disso sai do seu computador.
- **Planejador de campanhas**: um quadro livre para cada campanha (no espírito do Miro e do Obsidian), com
  personagens, NPCs, inimigos, locais, itens, facções, sessões, notas, imagens e molduras ligados entre si.

Tudo fica neste computador: não há contas, internet nem servidor.

## Cópia de segurança antes da 1.0

Na primeira vez que esta versão abre, o COGITO copia a pasta `Documentos\COGITO` inteira para
`Documentos\COGITO-copia-antes-da-1.0-<data>` e confere a cópia. Um aviso mostra onde ela ficou (com **Mostrar na
pasta**). Ela é só sua: pode apagá-la quando quiser. Se faltar espaço no disco, o aviso diz quanto é preciso e o
COGITO tenta de novo na próxima abertura.

## Conta e plano

O COGITO funciona inteiro sem conta e sem internet. Em **Configurações → Conta** aparece "Uso local, sem conta" e o
plano Free: tudo que roda no seu computador, sem limite de livros, campanhas ou arquivos. Login, sincronização e cópias
na nuvem chegam na versão 1.4, com o plano PRO.

## Extensões

O **RPG** (campanhas do Planejador, sistema de regras, fichas e cartas; no Escritor, os blocos de RPG, a tabela de
rolagem e os dados) é uma **extensão**: liga e desliga em ⚙ Configurações → **Extensões**. Quem já tinha campanhas
começa com ela ligada; numa instalação nova ela vem desligada. Desligar só esconde: nenhuma campanha ou livro é
apagado, e livros com blocos de RPG continuam abrindo e exportando iguais. Religar mostra tudo de novo.

## Quadro e Memórias

**Quadro** (no balão do alto) ou o planeta **Quadro e Memórias** na Início abrem a área, com um seletor **Memórias /
Quadros** à direita do título.

### Memórias: as notas

As **Memórias** são notas em Markdown,
cada uma um arquivo `.md` em `Documentos\COGITO\Memorias`, que você também pode abrir e editar no Bloco de Notas ou em
outro editor.

- **Nova nota** cria "Nova nota"; troque o nome no título (Enter ou sair do campo). **Abrir pasta** mostra a pasta no
  Windows. Busca sem acento no nome, no texto e nas etiquetas; clique numa etiqueta para filtrar.
- **Escrever** e **Ver** (`Ctrl+E`): escreva em Markdown (`# título`, `**negrito**`, `*itálico*`, `- lista`,
  `- [ ] tarefa`, `> citação`, blocos de código) e veja formatado. A nota é gravada sozinha logo depois de cada mudança
  (`Ctrl+S` grava na hora) e também ao trocar de aba, ir a outra área ou fechar o app.
- **Ligar notas:** digite `[[` e escolha a nota na lista (setas e Enter). Em **Ver**, o link abre a nota; um link para
  uma nota que ainda não existe aparece em vermelho e, ao clicar, cria a nota.
- **Ligações** (painel da direita, `Ctrl+.`): **Citado por** (as notas que ligam para esta) e **Links desta nota**.
- **Etiquetas:** digite embaixo do título e Enter; o `×` tira.
- **Renomear** atualiza os links nas outras notas. No menu `…` de cada nota: Abrir, Renomear, Duplicar e Excluir (vai
  para a Lixeira do COGITO). A estrela favorita; as notas também entram em Recentes.
- Se você editar uma nota fora do COGITO enquanto ela está aberta aqui, o que você escreveu no app não se perde: vai para
  uma nota "(conflito …)", e um aviso oferece abri-la.

### Quadros

Um **quadro** é uma tela infinita para organizar ideias. Cada um é uma pasta em `Documentos\COGITO\Quadros`.

- **Novo quadro** cria e abre um quadro; troque o nome no título, no alto. Na lista, o menu `…` tem Abrir, Renomear,
  Duplicar e Excluir (vai para a Lixeira); a estrela favorita, e os quadros entram em Recentes e nas abas de documento.
- **Ferramentas** (à esquerda): **Mover** (`V`), **Texto** (`T`, clique e escreva), **Caixa** (`B`, arraste para
  desenhar), **Cartão**, **Moldura** (o que fica dentro anda junto), **Imagem** (também dá para arrastar ou colar
  imagens), zoom e **Enquadrar tudo**. Dois cliques no fundo criam um cartão.
- **Cartão simples**: dois cliques para escrever, em Markdown. `[[Nome da nota]]` vira link: clicar abre a nota das
  Memórias (ou a cria, se ainda não existe). Com o cartão selecionado, **Transformar em nota** (painel da direita)
  cria uma nota com o texto e põe no lugar um cartão de nota.
- **Painel Notas** (botão **Notas** no alto): busque e **arraste uma nota para o quadro**, ou clique nela para pô-la no
  centro. Vira um **cartão de nota**, que mostra o título e o começo do texto e se atualiza quando a nota muda; dois
  cliques abrem a nota. As notas que já estão no quadro aparecem marcadas com "no quadro". Se a nota for excluída, o
  cartão avisa "nota não encontrada"; restaurá-la da Lixeira religa o cartão.
- **Setas**: passe o mouse numa peça e arraste uma das bolinhas até outra peça.
- Atalhos: `Ctrl+Z`/`Ctrl+Y` desfazem e refazem, `Ctrl+A` seleciona tudo, `Ctrl+D` duplica, `Delete` apaga, as setas
  empurram (com `Shift`, mais longe) e `Esc` volta ao Mover. O quadro é gravado sozinho, com cópias automáticas.

## Arquivos: Recentes e Favoritos

**Arquivos**, no balão do alto, tem três seções num seletor em balão, à direita do título: **Recentes** lista os livros,
notas, quadros e campanhas abertos por último neste computador; **Favoritos**, os marcados com a **estrela** — nos cartões de livro e
nas linhas de notas, quadros e campanhas. Um clique abre o documento na aba dele. Campanhas só aparecem com o RPG ligado. Favoritos e
recentes ficam em `Documentos\COGITO\.cogito` e acompanham a pasta numa cópia de segurança.

**Lixeira**: excluir um livro, nota, quadro ou campanha move a pasta (ou o arquivo `.md`) para `Documentos\COGITO\Lixeira`. Ali dá para
**Restaurar** (volta igual, no mesmo lugar) ou **Esvaziar lixeira** (com confirmação; os itens vão para a lixeira do
Windows). Nada sai da lixeira sozinho.

**Duplicar**: no menu do livro (`…` no cartão) e nos botões da campanha. A cópia leva imagens, anexos e arquivos, e
ganha "(cópia)" no nome.

## Tela Início

O app sempre abre na **Início**: uma constelação com o **Cogito** — o mascote, um olho em pixel art com bracinhos e
perninhas — no centro e um **planeta** para cada área, ligado a ele por linhas tracejadas. **Escrita** abre a lista de
livros, **Quadro e Memórias** as notas e os quadros e **RPG** (extensão) a lista de campanhas. **Finanças** e **Editor de imagens**
aparecem apagados, com a versão em que chegam (1.2 e 1.3); clicar neles só avisa isso.

O Cogito segue o mouse com o olhar, pisca, aponta para o planeta sob o mouse, sorri e pula ao abrir uma área, faz cara
de dúvida diante do que ainda não existe e dorme se ninguém mexe por um tempo. Com "reduzir movimento" ligado no
Windows, ele e os planetas ficam parados (o olhar continua seguindo o mouse).

No alto da janela, no centro, o **balão das áreas**: **Início**, **Escrita**, **Quadro**, **Finanças**, **Imagens**
(as duas últimas apagadas, com a versão em que chegam), **RPG** (se estiver ligado), **Arquivos** e o ícone das
**Configurações**. A área em que você está fica destacada em verde-oliva. Ir a outra área grava o documento aberto,
que continua na sua aba. Em janelas mais estreitas, o balão mostra só os ícones (o nome aparece ao parar o mouse).

À esquerda, as **abas dos documentos abertos** (**Abertos**): livros, notas e campanhas, vários ao mesmo tempo, cada um com
o seu `×`. Trocar de aba grava o documento atual e reabre o outro (o "desfazer" recomeça a cada troca); o `×` grava e
fecha. Atalhos: `Ctrl+Tab` e `Ctrl+Shift+Tab` trocam de aba (passando pela Início), `Ctrl+W` fecha a aba ativa. As abas
não ficam guardadas ao fechar o app. Embaixo da coluna, o cartão **Uso local, sem conta**. Em janelas estreitas, a
coluna mostra só os ícones.

O **painel da direita** (Inserir, Dados… no Escritor; a ficha selecionada no Planejador) recolhe e volta com o botão
**Painel** (no alto, à direita) ou com `Ctrl+.`. No Escritor ele reabre na mesma aba; no Planejador, o app lembra se você o deixou recolhido. No canto direito do alto, o botão da **lua** (ou do **sol**) troca o tema claro e escuro em qualquer tela. Embaixo,
a **barra de status** mostra se o documento está salvo, a resposta da última ação (por exemplo, "Abrindo Escrita") e a
versão do app. Na Início, ela também diz o que cada planeta abre quando você passa o mouse sobre ele.

Acima da constelação, o título **Início** e o botão **Pasta dos dados** (abre `Documentos\COGITO` no Explorador). O
quadro da constelação é o único lugar em estilo terminal e 8 bits; ao passar o mouse sobre um planeta, a barra de status
diz o que ele abre ("Abrir Escrita · Livros / Textos") e, na Início, a tecla **T** também troca o tema. Em janelas baixas, a
constelação vira uma lista que rola.

## Como usar no Windows

**Opção A — instalador**
1. Baixe `COGITO-Instalador-<versão>.exe` na página de [Releases](../../../releases/latest) e abra.
2. Escolha a pasta e conclua. O COGITO aparece no menu Iniciar e na área de trabalho.

**Opção B — pacote pronto (sem instalar nada)**
1. Baixe `COGITO-<versão>-windows-x64.zip` nas [Releases](../../../releases/latest) e extraia em uma pasta (por exemplo `C:\COGITO`).
2. Abra `COGITO.exe`. Se quiser, crie um atalho na área de trabalho (botão direito › Enviar para › Área de trabalho).

Na primeira abertura o Windows pode mostrar o aviso "O Windows protegeu o computador", porque o programa não é
assinado digitalmente. Clique em **Mais informações › Executar assim mesmo**.

**Opção C — gerar o instalador no seu PC**
1. Instale o [Node.js](https://nodejs.org) (versão 20 ou mais nova).
2. Na pasta do projeto, rode:
   ```
   npm install
   npm run dist
   ```
3. O instalador aparece em `release\COGITO-Instalador-<versão>.exe` (e o `.zip` ao lado).

## Onde ficam os seus dados

Tudo fica em `Documentos\COGITO`:

```
Documentos\COGITO
├─ Livros\<livro>\
│   ├─ livro.json        o livro (capítulos, seções, páginas, sumário)
│   ├─ livro.json.bak    a versão gravada imediatamente antes
│   ├─ imagens\          imagens inseridas nas páginas (entram na exportação)
│   ├─ anexos\           arquivos só de consulta (NÃO entram na exportação)
│   └─ backups\          cópias automáticas com data e hora
├─ Planejador\           campanhas do Planejador (quadro, imagens e cópias automáticas)
├─ Memorias\             suas notas, uma por arquivo .md (abrem em qualquer editor de texto)
├─ Quadros\              seus quadros (quadro.json, imagens e cópias automáticas)
├─ Biblioteca\           PDFs de consulta, independentes dos livros (NÃO entram na exportação)
├─ Fontes\               fontes suas (ex.: Bree Serif Bold para os capítulos)
└─ .cogito\              arquivos do próprio app: suas preferências (configuracoes.json), favoritos e recentes
```

Para copiar seus livros para outro computador ou fazer um backup externo, basta copiar a pasta `Documentos\COGITO`.
As preferências (tema, sons, tamanho da interface, larguras dos painéis…) vão junto, na pasta `.cogito`.

### Salvamento e proteção contra perda

- Cada alteração é gravada sozinha em cerca de um segundo; o indicador no topo mostra **Salvo**, **Salvando…** ou o erro.
- A gravação é feita em arquivo temporário e só depois substitui o original — uma queda de energia não deixa o livro pela metade.
- Backups automáticos: ao abrir o livro e a cada 5 minutos de trabalho (ficam os 40 mais recentes). Restaure em ⚙ › Backups.
- Se o arquivo principal estiver ilegível, o COGITO abre a cópia mais recente e avisa.
- Se não for possível gravar na pasta do livro, uma cópia de recuperação é guardada em `%APPDATA%\COGITO\recuperacao`.
- Livros e campanhas excluídos vão para a Lixeira do COGITO (Arquivos → Lixeira), de onde dá para restaurar; anexos e
  PDFs da biblioteca excluídos vão para a Lixeira do Windows.

## Visual e fontes

**Edição de Natal**, em 8 bits: luzinhas de pixels penduradas no alto do quadro da constelação, na Início, e gorro em
pixel art no Cogito do logo (as outras telas ficam só com o gorro). As luzes fazem o **pisca-pisca clássico** (sequência,
alternado, todas piscam, ondas, acende devagar, cintilante, combinação e acesas, em ciclo). Em ⚙ Configurações →
**Enfeites de Natal** escolha **Pisca-pisca** (o programa clássico), **Suave** (cintilar devagar) ou **Sempre acesas**, ou desligue os enfeites.

Visual **limpo e moderno**: fonte Inter, cantos arredondados e sombras suaves; tema escuro quase preto com cartões
grafite, tema claro em branco e cinza bem claro, e um único destaque, o **verde-oliva** (`#A3AE5E` no escuro, `#5F6B28` no claro), nos botões principais, itens ativos e
links. O vermelho só aparece em perigo e erro (excluir, falhas). As cores que você escolhe para campanhas, fichas,
cartas e livros não mudam, e os seletores de cor oferecem as mesmas cores de sempre. O Planejador fica sempre escuro.
O estilo terminal e os 8 bits ficam só no quadro da constelação, na Início.

**Interface**: Inter (embutida). **Quadro da constelação, fichas e cartas**: IBM Plex Mono (embutida).

**Páginas do livro** (o que vai para o PDF):

| Uso | Fonte |
| --- | --- |
| Título do capítulo (estilo "Título") | Bree Serif Bold |
| Cabeçalhos (estilo "Subtítulo") | Archivo Black |
| Tópicos (estilo "Título menor") | Roboto Slab Bold |
| Texto | Literata |
| Números | Rajdhani Semibold |

A versão gratuita da **Bree Serif** só tem o peso Regular: ela vem embutida e o app aplica o negrito por cima. Se você
tiver o arquivo da Bree Serif Bold, instale-o no Windows ou copie-o para `Documentos\COGITO\Fontes` (nome com "Bree" e
"Bold"). No DOCX exportado, o Word só mostra essas fontes se estiverem instaladas; o PDF já as leva embutidas.

Sons de clique e de dados são gerados pelo próprio app (sem arquivos de áudio) e podem ser desligados em ⚙.

## Recursos

- **Livros**: criar, abrir, renomear e excluir; páginas A4 e A3 (formato do livro e também por página); 1 ou 2 colunas;
  papel cinza, branco ou pergaminho.
- **Estrutura**: capítulos › seções › páginas, reordenáveis arrastando ou pelo menu "⋯".
- **Editor**: títulos, negrito/itálico/sublinhado/tachado, alinhamento, listas, citações, tabelas, imagens
  (inserir, colar ou arrastar) e blocos de RPG — ficha de personagem, bloco de criatura, item ou magia,
  nota do mestre, texto para leitura e tabela de rolagem.
- **Formas**: retângulo, círculo, triângulo, losango, hexágono, estrela, faixa, seta e linha, com cor, contorno e
  texto. Clique e arraste as alças para redimensionar (`Shift` mantém a proporção); o texto pode contornar a forma.
- **Tabelas com fórmulas**: comece uma célula com `=` (`=A1+B2`, `=SOMA(A1:A5)`, `MÉDIA`, `MÍN`, `MÁX`, `CONT`,
  `ARRED`, `ABS`). Arraste a borda das colunas para mudar a largura. PDF e DOCX levam o resultado calculado.
- **Contorno de PNG**: numa imagem PNG com fundo transparente, escolha "Contorno" e o texto acompanha o desenho.
- **Ferramenta Mover** (botão "Mover" na barra ou `Ctrl+M`): arraste imagens e formas para qualquer ponto da página,
  por cima do texto. Segure **Shift** enquanto arrasta para encaixar nas guias (bordas e centro da página, margens e os
  outros elementos soltos). `Esc` sai da ferramenta. Um elemento solto mostra **Livre ✥** na barra; clique para
  devolvê-lo ao texto. A posição é a mesma no PDF e no DOCX.
- **Número da página**: no centro, embaixo. Em ⚙ escolha só o número ("3"), o contador ("3 / 12", padrão) ou por
  extenso ("Página 3 de 12").
- **Visualização**: uma página ou duas lado a lado (pares 1–2, 3–4…), com zoom pelos botões ou por `Ctrl` + rolagem
  do mouse. Quando o texto passa do fim da página, o app avisa e oferece mover o excedente para novas páginas.
- **Corretor ortográfico**: português do Brasil, sem internet (o dicionário vem no app). Palavras erradas
  ficam sublinhadas; o botão direito mostra sugestões e "Adicionar ao dicionário". É ortografia, não gramática.
- **Painéis ajustáveis**: arraste a borda do cartão da estrutura, do painel de ferramentas ou da consulta para mudar a
  largura (duplo clique restaura). Em ⚙ há também o tamanho geral da interface (80% a 150%).
- **Busca**: procura no texto do livro aberto e leva à página (`Ctrl+F`).
- **Sumário**: gerado a partir de capítulos e seções, clicável, com edição manual (renomear, ocultar, itens extras)
  preservada quando a estrutura muda.
- **Dados**: d4, d6, d8, d10, d12, d20, d100 e fórmulas como `2d6+3`, com animação e som de rolagem;
  histórico com as 6 últimas rolagens.
- **Biblioteca**: PDFs de consulta abertos dentro do app, ao lado do editor, com busca no texto.
- **Anexos**: arquivos de consulta do livro, abertos pelo programa padrão do Windows. Anexos que rodam um programa
  (`.exe`, `.bat`, `.ps1`, `.js`, atalhos, planilhas com macro, imagens de disco…) pedem confirmação antes; abra só se
  confiar na origem do arquivo.
- **Exportação**: PDF (idêntico ao que aparece na tela, com sumário clicável) e DOCX (títulos, tabelas, imagens e
  sumário; ao abrir no Word, aceite "atualizar campos" para preencher os números de página).

Atalhos: `Ctrl+S` grava na hora · `Ctrl+M` liga a ferramenta Mover · `Ctrl+Home/End` vai ao começo/fim do texto · `Ctrl+F` busca (na barra lateral) · `Ctrl` + rolagem dá zoom · `Ctrl+PageUp/PageDown` troca de página · `Ctrl+B/I/U` formatação · `Ctrl+Z/Y` desfazer/refazer.

## Planejador de campanhas

Pelo planeta **RPG** da Início (ou **RPG** no balão do alto), a lista de campanhas, em forma de painel: números do total (campanhas, fichas,
personagens e inimigos), as campanhas abertas por último, pílulas para ordenar (Recentes, Nome, Mais fichas) e a
busca. Embaixo, a **lista** das campanhas e o **detalhe** da escolhida: nome, ícone, **foto** de capa, descrição, quantas
fichas de cada tipo, os rostos dos personagens e os botões Editar capa (nome, descrição, ícone, cor e foto), Abrir
pasta, Excluir (vai para a lixeira) e **Abrir quadro** (ou dois cliques na campanha).

**O quadro** (abre ao clicar na campanha):
- **Tela infinita**: rolagem move, **Ctrl + rolagem** aproxima, **arrastar no fundo** seleciona vários, **Espaço**,
  botão do meio ou direito + arrastar move a visão. "Enquadrar tudo" na barra da esquerda.
- **Fichas** (barra da esquerda): **Personagem**, **NPC** e **Inimigo** aparecem como cartas de personagem (com a
  ficha de jogo: Vida, Resiliência, Defesa, Alma, atributos, ataques ou habilidades e cartas); **Local**, **Item**,
  **Facção**, **Sessão** e **Nota** como cartões de texto no estilo do Obsidian Canvas (nome acima, borda na cor da
  ficha, título, imagem à direita com legenda, texto com **Markdown**: `#` títulos, `**negrito**`, `*itálico*`, listas
  `-` e `1.`, `>` citação, `---` linha, e `[[links]]`), com etiquetas;
  **Imagem**; e **Moldura** para agrupar (pegue a moldura pelo rótulo; ela leva junto o que está dentro).
  Dois cliques no fundo criam uma nota rápida. Fichas novas procuram um espaço livre perto do centro.
- **Ligações (setas e linhas estilo Miro)**: passe o mouse sobre uma ficha e arraste uma das **4 bolinhas** (em cima,
  à direita, embaixo, à esquerda) até outra ficha. Clique na ligação para editar: legenda ("traiu", "mora em"),
  **formato** (reta, curva ou cotovelo), **traço** (sólido, tracejado ou pontilhado), **ponta** no início e no fim
  (nenhuma, seta, triângulo, círculo, losango ou barra), **espessura**, cor, os **lados** de saída e chegada (ou
  automático), inverter e apagar. Os **estilos prontos** (Linha, Seta, Curva, Fluxo, Mão dupla, Pista, Segredo,
  Rompido) aplicam tudo de uma vez; o último estilo usado vale para as próximas ligações.
- **Ferramentas** (barra da esquerda): **Mover** (`V`), **Texto** (`T`, clique e escreva um texto solto) e **Caixa de
  texto** (`B`, texto dentro de uma caixa). Dois cliques num texto editam; o painel da direita muda tamanho,
  alinhamento, negrito, itálico e cor. `Esc` volta ao Mover.
- **Guias de alinhamento**: arraste fichas segurando **Shift** para encaixar nas bordas e no centro das outras.
  Shift + clique (sem arrastar) soma à seleção; as setas do teclado empurram a seleção (Shift: 10 de cada vez).
- **Barras ajustáveis**: arraste a borda da barra da esquerda ou da direita para mudar a largura (duplo clique restaura).
- **Links no texto (Obsidian)**: escreva `[[Nome]]` no texto de uma ficha. Ao digitar `[[`, aparecem sugestões
  (Enter completa). No quadro o link vira uma etiqueta clicável que leva até a ficha; um link para algo que ainda não
  existe fica marcado e pode criar a ficha. O painel mostra as ligações, quem a ficha cita e **quem cita a ficha**.
  O botão `[[ ]]` mostra essas citações como linhas tracejadas no quadro.
- **Imagens**: arraste do computador para o quadro, cole (Ctrl+V) ou use o botão Imagem. Ficam na pasta da campanha.
- **Busca** (Ctrl+F): apaga o que não combina; Enter vai de um resultado ao outro.
- **Desfazer e refazer** (Ctrl+Z / Ctrl+Y), **Delete** apaga, **Ctrl+D** duplica, **Ctrl+A** seleciona tudo.
- **Painel da direita**: edita a ficha selecionada (tipo, nome, subtítulo, cor, ícone, imagem, etiquetas, texto e,
  nos personagens e inimigos, a ficha de jogo — Vida, Resiliência, Defesa, Alma, atributos, **capacidades**, ataques e cartas); sem seleção, mostra a campanha e os atalhos.
- **Salvamento automático** a cada alteração, com cópia da versão anterior e cópias periódicas na pasta `backups`.

**Cartas no quadro**: tons cinza sóbrios, com um filete de cor discreto por tipo e ícones em todos os números, atributos
e capacidades. O **chefe** vira uma carta larga, do tamanho de duas cartas lado a lado, com a arte maior à esquerda.

**Cartas de personagem** (bordas grossas, sombra dura e blocos de cor chapada, em pares de cor: um tom escuro no corpo e
um vivo no destaque): jogadores azul-marinho e amarelo-ouro, NPCs verde-floresta e sálvia, criaturas meia-noite e pink,
chefes bordô e bege. As cartas de equipamento, habilidade e poder oculto usam a mesma paleta de 10 pares (escolha o par
no editor da carta). A arte é o retrato (sem retrato, o ícone).
**Dois cliques na carta** (ou "Abrir ficha" no painel) abrem a **ficha completa**: retrato, Vida, Resiliência, Defesa e
Alma (nas criaturas, o Dano), a história, os atributos, as ações e a lista de cartas, nos cinzas do sistema, com o botão para editar.
- Canto superior esquerdo: **Vida** (gota) e **Resiliência** (escudo); direito: **Defesa** (alvo) e **Alma** (espírito).
- Nome no centro, **atributos** abaixo (3 letras e o valor, até 6) e o **instrumento** no rodapé: a arma equipada com
  rolagem, com o dano e as ações para recarregar.
- **Criaturas** mostram Vida, Resiliência, Dano e as **habilidades**: 2 para criaturas comuns, 4 para chefes.

## Sistema de regras (qualquer RPG)

Cada campanha do Planejador tem o seu **sistema de regras**. Ele define o que existe nas fichas e como os ataques
são rolados, para você testar o seu sistema próprio ou jogar com D&D, Call of Cthulhu, Ordem Paranormal,
Daggerheart, Pathfinder ou qualquer outro.

**Escolher**: ao criar a campanha, em **Sistema de regras**. Depois, em **Editar sistema** (painel da campanha, sem
nada selecionado, ou no topo da ficha de jogo de um personagem ou criatura).

| Modelo | O que vem pronto |
| --- | --- |
| COGITO | Vitalidade, Resiliência, Defesa, Alma, ações de combate e de movimento; Origem, Nível, Filiação, Clichê; Atributos e Capacidades |
| D&D 5ª edição | PV, CA, Espaços de Magia, Bônus de Proficiência, Iniciativa, Deslocamento; Espécie, Classe, Nível, Antecedente, Alinhamento; seis atributos, testes de resistência e 18 perícias; ND para monstros |
| Call of Cthulhu 7ª ed. | PV, Sanidade, Pontos de Magia, Armadura, Sorte, Movimento; Ocupação, Idade, Residência; oito características e perícias; acerto em porcentagem |
| Ordem Paranormal | PV, PE, Sanidade, Defesa, Resistência a Dano, NEX, Deslocamento; Origem, Classe, Trilha, Patente; cinco atributos e 20 perícias; VD e Elemento para ameaças |
| Daggerheart | PV, Estresse, Esperança, Evasão (Dificuldade para adversários), Armadura, Limiares; Ancestralidade, Comunidade, Classe, Subclasse, Nível; seis atributos e Experiências; crítico com dados iguais |
| Pathfinder 2ª edição | PV, CA, Pontos de Foco e de Heroísmo, Percepção, Deslocamento; Ancestralidade, Herança, Antecedente, Classe, Nível; atributos, salvamentos e perícias; crítico por 10 acima da CA |
| Em branco | Só Vida e Defesa e uma lista de Atributos vazia |

**O editor tem quatro abas**:
- **Campos**: cada número, barra ou texto da ficha, com ícone, nome, sigla, tipo, **função**, quem tem
  (personagem, NPC, criatura), se aparece na carta e o valor inicial (e um valor próprio para criaturas). As setas
  mudam a ordem; o X remove. Os botões embaixo criam um número, uma barra ou um texto.
- **Listas**: grupos de nome e valor (Atributos, Perícias…), com ícone, quem tem, se aparecem na carta e os itens de
  partida das fichas novas (cada item com ícone).
- **Nomes**: como se chamam personagem, NPC, criatura e chefe; ataques, habilidades, acerto, dano e as habilidades de
  origem; e os três tipos de carta (ex.: Item, Poder e Ritual, ou Equipamento, Característica e Magia).
- **Rolagens**: como o ataque acerta (rolagem contra a defesa, porcentagem com 1d100 ou automático) e a rolagem de
  acerto das ações novas.

**Funções dos campos**: *Vida* (a barra em destaque na carta), *Defesa* (o número que o acerto precisa alcançar),
*Recurso* (o que as cartas gastam: uma carta com custo “2 PE” gasta 2 do recurso de sigla PE), *Armadura*, *Ações por
turno* e *Movimento*. Campos sem função aparecem na ficha e na carta.

**Na ficha**: o painel mostra os textos (identidade), os números e as listas do sistema. Cada item de lista tem
ícone, nome e valor próprios, e dá para somar ou tirar itens só naquela ficha. Valores aceitam texto (“16 (+3)”,
“9 m”, “5%”).

**Trocar de sistema não apaga nada**: os valores ficam guardados pelo nome interno de cada campo; campos novos
recebem o valor inicial; listas com o mesmo nome levam os valores dos itens iguais, e itens antigos preenchidos
continuam no fim da lista. **Copiar de outra campanha** traz o sistema inteiro de outra campanha.

## Desenvolvimento

```
npm install
npm run dev        # abre o app em modo de desenvolvimento
npm test           # testes de dados e sumário
npm run build      # verificação de tipos + build da interface
npm start          # build + abre o app
npm run dist       # instalador e .zip para Windows (rodar no Windows)
npm run dist:zip   # só o .zip (funciona também em Linux/macOS)
```

Tecnologia: Electron + React + TypeScript (Vite). Editor TipTap/ProseMirror, leitor de PDF pdf.js, DOCX via `docx`.

- `electron/main.cjs` — janela, arquivos locais, backups, biblioteca, exportação. Bloqueia qualquer acesso à rede.
- `src/model.ts` — modelo do livro e geração do sumário. `src/store.ts` — estado e salvamento automático.
- `src/components/` — interface (`icons.tsx` tem os ícones). `src/editor/` — extensões e modelos de blocos. `src/export/` — PDF e DOCX.
- `src/lib/sound.ts` — sons sintetizados. `src/lib/fonts.ts` — carregamento da fonte de títulos.
- `src/styles/app.css` — paleta e interface.
- `electron/planner.cjs` — campanhas do Planejador no disco (gravação atômica, cópias, imagens).
- `src/planner/` — lista de campanhas, quadro infinito, painel e modelo (`model.ts`, testado em `tests/planner.test.ts`).
- `src/game/` — cartas, cartas de personagem, ícones do sistema e tipos.
- `src/styles/page.css` — aparência das páginas (a mesma no editor e no PDF).
