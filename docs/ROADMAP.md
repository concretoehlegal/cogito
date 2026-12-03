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
