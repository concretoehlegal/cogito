# Migração

Objetivo: nenhum usuário perde dados ao atualizar. Vale para qualquer mudança de formato, pasta ou estrutura.

## Regras gerais
1. **Copiar antes de mudar.** Antes de qualquer migração que altere arquivos, cópia de segurança verificada.
2. **Nunca mover nem apagar arquivos do usuário sem aprovação** (ADR-004). Lixeira em vez de exclusão.
3. **Leitura tolerante, gravação no formato novo só ao salvar.** O `.bak` continua guardando a versão anterior.
4. **Volta atrás:** enquanto possível, a versão anterior do app deve continuar abrindo os dados.
5. **Testes:** toda migração tem teste de unidade com um arquivo no formato antigo (ex.: `tests/system.test.ts` para o
   formato de ficha da 0.16 → 0.17).

## 0.17 → 1.0 (Foundation)
| Item | O que muda | Risco | Como |
| --- | --- | --- | --- |
| `livro.json`, `plano.json` | **nada** | nenhum | formatos e pastas iguais (ADR-004) |
| Registro de objetos | arquivo novo `.cogito/indice.json` | baixo | criado varrendo as pastas; pode ser apagado e refeito |
| Favoritos e recentes | arquivo novo `.cogito/estado.json` | baixo | começa vazio |
| Preferências (1.0-f) | `localStorage` → `.cogito/configuracoes.json` | baixo | na primeira abertura (o arquivo não existe), a interface lê do `localStorage` só as preferências (`cogito.prefs`, `theme`, `viewMode`, `zoom`, `rightTab`, `planLinkStyle`, `planTextLinks`) e manda gravar, uma vez; o arquivo anota `migrated`. Depois o arquivo manda. O `localStorage` não é apagado (a 0.17 continua lendo o que tinha; mudanças feitas na 1.0 não aparecem nela). Histórico de rolagens e página de cada PDF continuam no `localStorage` |
| Cópia de segurança | `Documentos/COGITO-copia-antes-da-1.0-<data>/` | espaço em disco | cópia completa na primeira abertura da 1.0 (a tela fica ocupada enquanto copia), com conferência de tamanho e quantidade de arquivos; sem espaço, avisa e tenta de novo na próxima abertura; a pasta `.cogito` (da própria 1.0) fica de fora; anotada em `.cogito/copia-1.0.json`; o usuário pode apagá-la depois |
| Tela inicial | substituída pela constelação (ADR-017), depois envolvida pela shell nova | nenhum para dados | só interface; a lista de livros e a de campanhas continuam, abertas pelos planetas Escrita e RPG; o app sempre abre na Início, e a chave `cogito.homeTab` do `localStorage` deixa de ser lida (não é apagada; a 0.17 continua usando-a) |
| Cores da interface | paleta preto/branco/oliva (ADR-017) | nenhum para dados | só CSS; as cores gravadas pelo usuário em livros, campanhas, fichas e cartas não mudam |
| Bestiário (ADR-015) | sai do app | nenhum para dados | `Bestiario/` fica no disco, intocada; campos de combate do `plano.json` continuam guardados; a aba lembrada pelo app deixa de ser lida (ver Tela inicial); as preferências do Bestiário saem do `localStorage` |
| Excluir livro ou campanha (1.0-e) | vai para a `Lixeira/` do COGITO em vez da lixeira do Windows | nenhum para dados | a pasta é movida inteira, com uma ficha ao lado; restaurar devolve com o mesmo id; esvaziar manda para a lixeira do sistema; itens antigos da `Lixeira/` aparecem e também podem ser restaurados |
| RPG como extensão (ADR-016) | Planejador liga/desliga | nenhum para dados | na primeira abertura, o app olha a pasta `Planejador`: com campanhas, liga; sem, desliga; a escolha fica em `cogito.prefs` (`rpg`). Desligar não apaga nada; livros com blocos de RPG continuam iguais |

Volta atrás: como os formatos não mudam, a 0.17 continua abrindo os mesmos livros e campanhas; os arquivos novos
(`.cogito/`) são ignorados por ela.

## Mudanças futuras previstas
- **1.1 (feito na 1.1-a):** TipTap 2 → 3 (ADR-006). Sem migração: o `livro.json` não muda. Validado com o roteiro
  `escritor-livro-1.0`, que abre um livro gravado pela 1.0, edita todas as páginas e confere que cada uma volta ao
  disco idêntica (atributos vazios, `null`, contam como ausentes, como já era na 1.0).
- **1.1-c (feito):** pasta nova `Memorias/` para as notas (ADR-021). Sem migração: nada existente muda; a pasta só é
  criada ao fazer a primeira nota. Notas que o usuário já tenha posto lá são lidas como estão; o cabeçalho com o id só
  entra quando a nota é editada no app (a versão anterior fica em `.cogito/bak-memorias/`). Volta atrás: a 1.0 ignora a
  pasta `Memorias`, e as notas continuam legíveis em qualquer editor de texto.
- **1.1-d (feito):** pasta nova `Quadros/` (um `quadro.json` por quadro, com `.bak` e cópias em `backups/`). Sem
  migração: nada existente muda, e as campanhas do Planejador ficam onde estão. Cartões de nota guardam só o id da
  nota; o texto continua no `.md`. Volta atrás: a 1.0 e a 1.1-c ignoram a pasta `Quadros`.
- **1.1+:** documentos do Writer fora do formato "livro" (documento simples) — novo tipo, sem converter os livros.
- **Mudança de pasta** (espaço de trabalho): só com ferramenta própria, cópia de segurança e aprovação.
