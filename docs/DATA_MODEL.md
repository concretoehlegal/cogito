# Modelo de dados

## 1. Onde os dados ficam (0.17.0)
Pasta de dados: `Documentos/COGITO` (Windows), ou o caminho em `COGITO_DATA_DIR` (usado nos testes).

```
Documentos/COGITO/
  Livros/<livro-id>/
    livro.json              documento do livro (fonte da verdade)
    livro.json.bak          versão anterior íntegra (gravação atômica)
    livro.corrompido-*.json cópia de um arquivo ilegível, guardada ao recuperar
    imagens/                imagens do livro
    anexos/                 arquivos de consulta (nunca exportados)
    backups/livro-AAAAMMDD-HHMMSS.json   até 40 cópias, a cada 5 min de trabalho
  Planejador/<plano-id>/
    plano.json (+ .bak)     campanha (quadro, fichas, ligações, sistema de regras)
    arquivos/               imagens e capa da campanha
    backups/                cópias periódicas
  Memorias/<título>.md      notas em Markdown (1.1-c): uma por arquivo, só no primeiro nível (subpastas são ignoradas)
  Quadros/<quadro-id>/      quadros livres (1.1-d)
    quadro.json (+ .bak)    peças, ligações, visão e nome do quadro
    imagens/img-<12 hex>.<ext>  imagens postas no quadro (até 25 MB cada)
    backups/quadro-AAAAMMDD-HHMMSS.json  até 30 cópias, a cada 5 min de trabalho
  Biblioteca/               PDFs de consulta + biblioteca.json (títulos)
  Fontes/                   fontes do usuário
  Bestiario/fundos/         imagens de fundo do Bestiário (sem uso desde a 1.0; fica intocada — ADR-015)
  Lixeira/                  itens excluídos: <id>-AAAAMMDD-HHMMSS/ (a pasta inteira) e, ao lado,
                            <id>-AAAAMMDD-HHMMSS.json (ficha: tipo, nome, origem, data) — desde a 1.0-e
  .cogito/                  indice.json (refeito a cada listagem) e estado.json (+ .bak: favoritos e aberturas) — 1.0-e;
                            copia-1.0.json (a cópia de segurança antes da 1.0 já foi feita: onde, quantos arquivos e bytes);
                            configuracoes.json (+ .bak): preferências do app — { version, values: { prefs, theme, viewMode,
                            zoom, rightTab, planLinkStyle, planTextLinks }, migrated? } — 1.0-f;
                            bak-memorias/<título>.md: versão anterior de cada nota gravada pelo app — 1.1-c
<pasta acima dos dados>/
  COGITO-copia-antes-da-1.0-AAAAMMDD-HHMMSS/   cópia completa feita na primeira abertura da 1.0 (sem a .cogito); do usuário
<userData do Electron>/
  recuperacao/<livro-id>.json   cópia de emergência quando a gravação normal falha
  Dictionaries/                 dicionário pt-BR do corretor
localStorage (interface)       estado de uso: cogito.dados (histórico de rolagens), cogito.pdfpos.* (página de cada PDF);
                               até a 0.17, também as preferências (lidas uma vez na migração da 1.0-f e não apagadas)
```

## 2. Formatos atuais

### Livro (`livro.json`, `version: 1`) — `src/model.ts`
`Book { version, id, title, author, format ('A4'|'A3'), pageStyle, showPageNumbers, pageNumberStyle?, createdAt,
updatedAt, chapters: Chapter[], toc }` · `Chapter { id, title, pages: Page[], sections: Section[] }` ·
`Section { id, title, pages }` · `Page { id, content: DocNode (JSON TipTap/ProseMirror), format?, columns? }`.
Validação mínima no processo principal (`isBook`: `id`, `title`, `chapters`).

### Campanha (`plano.json`, `version: 1`) — `src/game/types.ts`
`Plan { version, id, name, description, icon, color, cover, createdAt, updatedAt, view, nodes: PlanNode[],
links: PlanLink[], system?: RuleSystem }`. `PlanNode` tem tipo (personagem, npc, inimigo, local, item, facção, sessão,
nota, imagem, moldura, texto, caixa), posição, tamanho, título, texto Markdown com `[[links]]`, etiquetas e, nas fichas
de jogo, `sheet { boss, vals, lists, actions, cards, ai }`. Campanhas sem `system` são normalizadas para o sistema
COGITO na abertura (`normalizePlan`, `src/game/system.ts`), sem perder valores.

### Nota (`Memorias/<título>.md`) — `electron/core/notes.cjs` (1.1-c)
Markdown comum, legível em qualquer editor. O nome do arquivo é o título da nota (sem `< > : " / \ | ? * [ ] # ^`,
sem nomes reservados do Windows, até 120 caracteres). Quando o app grava a nota, entra no topo um cabeçalho YAML curto:

```
---
id: nota-<12 hex>
tags: [projeto, ideias]
---
texto em Markdown, com [[Outra nota]], [[Outra nota#Seção]] e [[Outra nota|apelido]]
```
- **Nota criada fora do app** (sem cabeçalho) é lida como está, com um id derivado do nome do arquivo
  (`nota-` + 12 hex do SHA-1 do nome em minúsculas). Abrir não muda o arquivo; o cabeçalho, com esse mesmo id, só entra
  quando a nota é editada no app.
- Outras linhas do cabeçalho (de outros programas) são preservadas na ordem; quebras de linha (`\r\n` ou `\n`) e o BOM
  também. Notas acima de 5 MB aparecem na lista, mas não abrem no app (`tooBig`).
- **Conflito:** se o arquivo mudou fora do app depois da última leitura, o que o app ia gravar vai para
  `<título> (conflito AAAAMMDD-HHMMSS).md` e a nota original fica como está.
- **Renomear** troca o nome do arquivo e atualiza os `[[links]]` das outras notas (comparando sem acento e sem
  maiúsculas; mantém `#seção` e `|apelido`), cada uma com gravação atômica e `.bak`.

### Quadro (`Quadros/<quadro-id>/quadro.json`) — `electron/core/boards.cjs` (1.1-d)
```
{ version: 1, id: "quadro-<12 hex>", name, createdAt, updatedAt,
  view: { x, y, zoom },
  nodes: [ { id, type, x, y, w, h, text?, title?, color?, src?, note? } ],
  links: [ { id, from, to, … } ] }   // mesmo formato de ligações do Planejador
```
- Tipos de peça: `nota` (cartão simples, texto Markdown no próprio `quadro.json`, com `[[links]]` para as Memórias),
  `memoria` (cartão ligado a uma nota: guarda só `note`, o id da nota; título e começo do texto vêm do `.md`),
  `texto`, `caixa`, `moldura` e `imagem` (`src` = nome do arquivo em `imagens/`).
- Cartão de nota cuja nota não existe mais mostra "nota não encontrada" e não perde o id: restaurar a nota da
  Lixeira religa o cartão.
- Leitura tolerante (`normalizeBoard`): campos desconhecidos são mantidos; peças e ligações sem `id` são descartadas;
  se o `quadro.json` estiver ilegível, abre o `.bak`.
- Imagens são servidas à interface por `cogito://app/__quadro/<quadro-id>/<arquivo>`, só com nomes `img-<12 hex>.<ext>`.

### Ids
Gerados no processo principal: prefixo + aleatório (`livro-<12 hex>`, `plano-<…>`); validados por `^[A-Za-z0-9_-]{4,60}$`.
Já são estáveis e independentes do nome — a base do registro de objetos.

## 3. Registro universal de objetos (1.0-e; alvo completo abaixo)
Índice reconstruível (ADR-003) que **aponta** para os arquivos acima, sem movê-los (ADR-004).

```ts
interface ObjectEntry {
  id: string;              // persistente; o mesmo id do arquivo (livro-…, plano-…)
  kind: string;            // 'livro' | 'campanha' | (futuro) 'documento' | 'quadro' | 'nota' | 'planilha' | ...
  module: string;          // 'writer' | 'rpg' | ...
  title: string;
  path: string;            // relativo à pasta de dados (ex.: 'Livros/livro-…/livro.json')
  createdAt: number; updatedAt: number;
  tags: string[]; favorite: boolean; archived: boolean; trashedAt?: number;
  formatVersion: number;
  refs?: string[];         // ids citados (para "citado por")
  sync?: { state: 'local' } // a partir da 1.4
}
```
- Guardado em `Documentos/COGITO/.cogito/indice.json` (arquivo novo, nunca substitui dados do usuário). Pode ser apagado:
  é reconstruído varrendo `Livros/`, `Planejador/`, `Memorias/` e `Quadros/`.
- Estado do usuário que não está nos arquivos (favorito, último acesso) fica em `Documentos/COGITO/.cogito/estado.json`
  para acompanhar a pasta em backups.
- Referências internas: `cogito://obj/<id>`; renomear ou mover não quebra (1.1).
- **Feito na 1.0-e** (`electron/core/workspace.cjs`): cada entrada do índice tem `id`, `kind` (`livro`, `campanha` e, do módulo `quadro`, `nota` desde a 1.1-c e `quadro` desde a 1.1-d),
  `module`, `title`, `path`, `createdAt`, `updatedAt` e `formatVersion`; `favorite` e `openedAt` vêm do `estado.json`.
  `tags`, `archived`, `trashedAt`, `refs` e `sync` ainda não existem. Itens excluídos não entram no índice: ficam na
  `Lixeira/` com a ficha ao lado.

## 4. Regras
- Todo formato tem `version` e uma normalização tolerante na leitura.
- Gravação sempre atômica, com `.bak`; nunca apagar o arquivo antigo antes do novo estar gravado.
- Campos novos opcionais; campos removidos continuam sendo lidos (migração), não descartados em silêncio.
