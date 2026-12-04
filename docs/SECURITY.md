# Segurança e privacidade

Segurança desde a arquitetura. Este documento não declara conformidade com a LGPD: isso exige avaliação jurídica
especializada; ele registra como o app trata dados e o que falta.

## O que já existe (0.17)
- **Janela:** `contextIsolation`, `sandbox`, `nodeIntegration: false`; a interface só fala com o sistema por
  `window.cogito` (preload), via `ipcRenderer.invoke`.
- **Rede:** todo pedido que não seja `cogito://` (ou o servidor de desenvolvimento) é cancelado no processo principal.
  O dicionário ortográfico nunca é baixado da internet.
- **Conteúdo:** CSP restritiva no `index.html` (`default-src 'self'`, sem `unsafe-eval`, `object-src 'none'`);
  janelas novas negadas; navegação para fora da origem do app bloqueada; permissões (câmera, microfone…) negadas.
- **Arquivos:** ids validados por expressão regular; nomes reduzidos a `basename`; caminhos do protocolo conferidos
  contra a pasta de origem; exportação só para caminhos escolhidos num diálogo nativo; gravação atômica com `.bak`,
  backups e cópia de recuperação.

## Riscos conhecidos (auditoria 2026-11-25)
| Risco | Gravidade | Plano |
| --- | --- | --- |
| `@tiptap/core` ≤ 3.30.3 (`mergeAttributes` e `__proto__`) | moderada; relevante ao importar documentos de terceiros | resolvido na 1.1-a: TipTap 3.35 (ADR-006); `npm audit` sem avisos nas dependências do app |
| `minimatch` (DoS) e `tar` via electron-builder | baixa; só nas ferramentas de empacotamento, não vão no app | na 1.1-a, `npm audit fix` corrigiu `cross-spawn` e levou o electron-builder a 26.18.1; os dois restantes dependem de versão nova do electron-builder (`npm audit --omit=dev` sem avisos) |
| SVG de livros servido na mesma origem do app | baixa | resolvido na 1.1-a: imagens, anexos, biblioteca, fontes e arquivos de campanha saem com CSP própria (`default-src 'none'` + `sandbox`) e `nosniff`; a página do app proíbe `frame` (`frame-src 'none'`) e a navegação para essas rotas é bloqueada (roteiro `seguranca-arquivos`) |
| Anexos de "todos os arquivos" abertos pelo programa padrão | baixa (ação do usuário) | resolvido na 1.1-a: programas, scripts, atalhos, macros e imagens de disco pedem confirmação ("Não abrir" é o padrão); lista em `electron/core/risky.cjs` |
| Preferências em `localStorage` | resolvido na 1.0-f | arquivo `.cogito/configuracoes.json` (atômico, com `.bak`, até 1 MB, nomes de chave validados) |

## Regras para o que vem
- **Credenciais (1.4):** tokens só no armazenamento seguro do sistema (`safeStorage` do Electron: DPAPI no Windows);
  nunca senha nem token em texto puro; nada sensível em logs.
- **Serviços pagos:** toda autorização validada também no servidor; o plano Free não dispara chamadas pagas em segundo plano.
- **Importação:** documentos importados (DOCX, Markdown, CSV, OFX) passam por validação e sanitização antes de entrar no editor.
- **Finanças:** dados privados, isolados de ambientes compartilhados, fora da página Início sem consentimento.
- **Dados pessoais:** mínimo necessário no servidor; exportação e exclusão de dados pessoais previstas na 1.4.
- **Dependências:** `npm audit` antes de cada versão; licença verificada antes de adicionar qualquer pacote.
- **Atualizações do app:** quando houver atualização automática, só pacotes assinados e verificados.
