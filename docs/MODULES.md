# Módulos

O COGITO é uma ferramenta **generalista** (ADR-014). Quatro pilares formam o app; o RPG vira uma **extensão à parte**
(ADR-016). Cada um tem um manifesto no **registro de módulos** (`src/core/modules.ts`), de onde a Início, a navegação
e o balão das áreas tiram o que mostrar. Estado: **existente** (já no app), **planejado** (com versão prevista). Nada planejado aparece como botão
ativo no app. Na tela Início, cada pilar e cada extensão é um planeta da constelação em volta do Cogito (ADR-017);
os que ainda não existem aparecem apagados, com a versão prevista.

## Os quatro pilares
| Pilar | Nome no código | Estado | Versão | Base no código atual |
| --- | --- | --- | --- | --- |
| Escrita | `writer` | existente (Escritor) | 1.0 como módulo; evolui na 1.1 | `src/components`, `src/editor`, `src/export`, `store.ts`, `model.ts` |
| Quadro e Memórias | `board` (id `quadro` no registro) | Memórias desde a 1.1-c; Quadros desde a 1.1-d | 1.1 | Memórias em `src/memorias/` + `electron/core/notes.cjs`; Quadros em `src/quadros/` + `electron/core/boards.cjs`; motor de quadro no Core desde a 1.1-b (`src/core/board/`), usado pelos Quadros e pelo Planejador |
| Finanças | `finance` | planejado | 1.2, após especificação própria | — |
| Editor de imagens e criação | `studio` | planejado | 1.3, após especificação própria | — |

## Extensões
| Extensão | Estado | Versão | Base no código atual |
| --- | --- | --- | --- |
| RPG (Planejador de campanhas) | existente; extensão desligável (1.0-d) | liga e desliga nas Configurações; carregado sob demanda | `src/planner`, `src/game`, `src/dice`, `electron/planner.cjs`; ponte `src/rpgBridge.ts` |

O **Bestiário** (combate em turnos) foi removido na 1.0 (ADR-015).

## Escrita
Hoje: livros paginados (A4/A3, 1–2 colunas, papel), capítulos/seções/páginas, sumário editável, tabelas com fórmulas,
formas, imagens com contorno e posição livre, blocos de RPG, corretor pt-BR offline, busca no livro, biblioteca de PDFs,
anexos, exportação PDF e DOCX, backups. Alvo: editor geral de documentos (estilos, cabeçalhos e rodapés, notas de
rodapé, contagem de palavras, busca e substituição, modo sem distrações, modelos, histórico, DOCX ida e volta, Markdown,
EPUB, referências a objetos). Os blocos de RPG passam a ser oferecidos pela extensão RPG.

## Quadro e Memórias
Um só pilar com duas vistas sobre a mesma base: o **quadro negro** (quadro infinito com cartões, setas, molduras,
textos e imagens, no espírito do Miro) e o **banco de memórias** (notas em Markdown com links `[[…]]`, "citado por",
etiquetas e busca, no espírito do Obsidian). Uma nota pode virar cartão no quadro, e o que está no quadro é nota com
links. Cada nota é um arquivo legível na pasta do usuário. Base: o quadro do Planejador, generalizado (sem fichas de RPG).

**Feito na 1.1-c (Memórias):** notas `Memorias\<título>.md` com cabeçalho YAML (id e etiquetas) só depois de editar no
app; lista com busca sem acento e filtro por etiqueta; Escrever/Ver em Markdown; `[[` com sugestões; painel Ligações
(citado por, links desta nota; link para nota que não existe cria a nota); renomear atualiza os links; Recentes,
Favoritos, Lixeira, Duplicar e abas de documento.

**Feito na 1.1-d (Quadros):** quadros livres em `Quadros\<id>\quadro.json` com o motor de quadro do Core; cartões
simples (Markdown, `[[links]]` que abrem ou criam notas, "Transformar em nota"); cartões de nota ligados ao `.md`
(título e começo do texto, dois cliques abrem a nota, "nota não encontrada" quando ela some e religa ao restaurar);
painel Notas com busca, arrastar ou clicar para pôr no quadro e marca "no quadro"; Texto, Caixa, Moldura, Imagem,
setas entre peças; lista na Início (seletor Memórias/Quadros), Recentes, Favoritos, Lixeira, Duplicar e abas de documento.

## Finanças
Controle de finanças pessoais: contas, lançamentos, categorias, orçamento e relatórios, tudo local. Dados privados,
isolados de ambientes compartilhados por padrão; sem Open Finance, conexões bancárias, operações reais, recomendações
de ativos ou cotações pagas; nada aparece na página Início sem consentimento explícito. Escopo fechado numa
especificação própria antes de começar. Visual: inspirado numa **carteira**, dentro da identidade do app (estilo
terminal, preto, branco e oliva — ADR-017).

## Editor de imagens e criação
Edição de fotos e criação gráfica no espírito do Affinity: camadas, ajustes (exposição, curvas, cor), seleção e
máscara, recorte, formas e texto, exportação PNG/JPG/WEBP, arquivo próprio com as camadas. É o pilar maior e mais
arriscado (desempenho com imagens grandes, memória, GPU), e começa por uma especificação e uma prova técnica
(Canvas 2D × WebGL) antes de qualquer tela.

## RPG (extensão)
Hoje: campanhas com quadro infinito, fichas e cartas, sistema de regras editável com 7 modelos (COGITO, D&D 5e, Call
of Cthulhu, Ordem Paranormal, Daggerheart, Pathfinder 2e, em branco). Alvo: extensão separada do app (ADR-016), que
usa o quadro do pilar Quadro e Memórias e o registro de objetos do Core em vez de duplicá-los. Quem já tem campanhas
continua com acesso a elas. O visual segue a paleta do app (o verde-limão sai — ADR-017); as cores que o usuário
escolhe para campanhas, fichas e cartas continuam como estão.

## Fora dos pilares
Planilhas (Sheets) e Projetos/tarefas saíram das versões planejadas; ficam como ideias para depois dos quatro pilares,
sem versão (ADR-014). Utilitários (anotações rápidas, calculadora, calendário, cronômetro, conversor de unidades,
seletor de cores) idem.

## Regras comuns
Tudo local, arquivos do usuário, referências por id, sem dependência entre módulos ou extensões (só pelo Core).
