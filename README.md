<p align="center">
  <a href="#o-que-tem-na-10"><img src="docs/readme/banner.svg" alt="COGITO: escreva e diagrame livros e planeje campanhas de RPG" width="100%"></a>
</p>

<p align="center">
  <a href="../../releases/latest/download/COGITO-Instalador.exe"><img src="docs/readme/baixar.svg" alt="Baixar o COGITO para Windows (instalador)" width="440"></a>
  <br>
  <a href="../../releases/latest/download/COGITO-windows-x64.zip"><img src="docs/readme/baixar-zip.svg" alt="Baixar a versão portátil (.zip)" width="440"></a>
</p>

<p align="center">
  <sub>Windows 10 e 11 · gratuito · funciona sem internet · em português</sub>
  <br>
  <a href="CHANGELOG.md">Novidades</a> &nbsp;·&nbsp;
  <a href="docs/MANUAL.md">Manual</a> &nbsp;·&nbsp;
  <a href="../../releases">Todas as versões</a> &nbsp;·&nbsp;
  <a href="../../issues/new?template=bug.yml">Relatar um problema</a> &nbsp;·&nbsp;
  <a href="../../issues/new?template=ideia.yml">Sugerir uma ideia</a> &nbsp;·&nbsp;
  <a href="../../discussions">Conversar</a>
</p>

<br>

O **COGITO** é um aplicativo para escrever e organizar o seu trabalho no seu computador. Não tem conta, não tem
assinatura e não usa internet: tudo fica numa pasta sua.

A versão **1.0** é o começo de uma ferramenta geral, com quatro áreas: **Escrita**, **Quadro e Memórias**,
**Finanças** e **Editor de imagens**. Nesta versão, a **Escrita** já está pronta e o **RPG** (campanhas e fichas)
vira uma extensão que você liga ou desliga. As outras três áreas aparecem no app com a versão em que chegam.

<p align="center"><img src="docs/readme/divisor.svg" alt="" width="100%"></p>

## O que tem na 1.0

<img src="docs/screenshots/inicio.png" alt="Tela Início: o Cogito no centro e as áreas como planetas em volta" width="100%">

- **Tela Início**: o **Cogito**, o mascote, fica no centro e segue o mouse com o olhar; cada área é um planeta.
- **Visual novo**: limpo e moderno, com cantos arredondados, tema escuro e tema claro (o botão da lua, no alto,
  troca).
- **Moldura nova**: as áreas num balão no alto; à esquerda, as abas dos livros e campanhas abertos, vários ao mesmo
  tempo (`Ctrl+Tab` troca, `Ctrl+W` fecha).
- **Arquivos**: **Recentes**, **Favoritos** (a estrela nos livros e campanhas) e uma **Lixeira** própria, de onde
  tudo volta.
- **Duplicar** livros e campanhas.
- **RPG como extensão**: em Configurações › Extensões. Desligar só esconde; nada é apagado.
- **Cópia de segurança** automática de tudo antes da primeira abertura da 1.0.
- O **Bestiário** (combate por turnos) saiu. Nada se perde: a pasta `Bestiario` continua em `Documentos\COGITO`.

<img src="docs/screenshots/inicio-claro.png" alt="Tela Início no tema claro" width="100%">

<p align="center"><img src="docs/readme/divisor.svg" alt="" width="100%"></p>

## As áreas

### Escrita

Livros diagramados página a página, com capítulos, sumário automático, tabelas com fórmulas, formas e imagens com
contorno de texto. Veja uma página ou duas lado a lado, e exporte em PDF e DOCX com as fontes embutidas.

<img src="docs/screenshots/escrita.png" alt="Escrita: um livro aberto com o painel Inserir à direita" width="100%">

### RPG (extensão)

Um quadro infinito por campanha. Personagens, NPCs e inimigos viram cartas com a ficha de jogo, em **qualquer
sistema de regras** (há modelos de D&D 5ª edição, Call of Cthulhu, Ordem Paranormal, Daggerheart, Pathfinder 2ª
edição e outros); locais, facções, sessões e notas viram cartões com Markdown e links <code>[[assim]]</code> entre
eles. Com a extensão ligada, a Escrita ganha fichas, blocos de criatura, tabelas de rolagem e dados.

<img src="docs/screenshots/rpg.png" alt="Quadro de uma campanha com cartas de personagem e inimigo, um local e uma nota" width="100%">

O passo a passo de cada recurso está no **[Manual](docs/MANUAL.md)**.

## Instalar

1. Clique em **Baixar para Windows** no alto desta página. Se preferir não instalar nada, use a **versão portátil**:
   extraia o `.zip` e abra o `COGITO.exe`.
2. Na primeira vez, o Windows pode avisar que **“protegeu o computador”**, porque o aplicativo ainda não tem assinatura
   digital. Clique em **Mais informações** e depois em **Executar assim mesmo**.

Livros e campanhas ficam em `Documentos\COGITO`. Para guardar um backup ou levar para outro computador, copie essa
pasta. O aplicativo também faz cópias automáticas enquanto você trabalha.

## Atalhos

| Onde | Atalho | O que faz |
| --- | --- | --- |
| Em todo o app | `Ctrl+Tab` / `Ctrl+Shift+Tab` | Troca de aba |
| Em todo o app | `Ctrl+W` | Fecha a aba (grava antes) |
| Escrita e quadro | `Ctrl+.` | Recolhe ou mostra o painel da direita |
| Início | `T` | Troca o tema |
| Escrita | `Ctrl+M` | Liga e desliga a ferramenta Mover |
| Escrita e quadro | `Shift` ao arrastar | Encaixa nas guias de alinhamento |
| Quadro | `V` · `T` · `B` | Mover · Texto · Caixa de texto |

## Próximos passos

| Versão | O que chega |
| --- | --- |
| 1.1 | **Quadro e Memórias**; a Escrita vira um editor geral de documentos; referências entre itens e busca em tudo |
| 1.2 | **Finanças**: carteira e orçamento |
| 1.3 | **Editor de imagens** |

Tem uma ideia? [Sugira aqui](../../issues/new?template=ideia.yml) ou comente nas [Discussões](../../discussions).

## Participar

| Para | Use |
| --- | --- |
| Avisar que algo deu errado | [Relatar um problema](../../issues/new?template=bug.yml) |
| Pedir um recurso ou melhoria | [Sugerir uma ideia](../../issues/new?template=ideia.yml) |
| Tirar dúvidas, mostrar o que criou, conversar | [Discussões](../../discussions) |
| Saber de cada versão nova | **Watch › Custom › Releases**, no alto da página, ou o [histórico de novidades](CHANGELOG.md) |

Antes de relatar um problema, veja se ele já está na [lista de problemas abertos](../../issues). O
[guia de participação](CONTRIBUTING.md) explica o resto.

## Para desenvolvedores

```bash
npm install
npm run dev        # abre o app em modo de desenvolvimento
npm run lint       # linter
npm test           # testes de unidade
npm run test:e2e   # testes de interface (depois do build)
npm run dist       # instalador e .zip para Windows
```

Feito com Electron, React, TypeScript e Vite; editor TipTap/ProseMirror, leitor pdf.js e exportação DOCX via `docx`.
Cada versão é compilada e publicada pelo GitHub Actions quando a versão do `package.json` muda no `main`.

## Licença

© 2026 o autor do COGITO. **Todos os direitos reservados.** O código está aberto para consulta e para acompanhar o
desenvolvimento; o aplicativo pode ser baixado e usado de graça. Detalhes em [LICENSE](LICENSE).
