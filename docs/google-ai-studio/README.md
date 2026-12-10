# Personapp · Frontend no Google AI Studio

**Versão documental 0.5 · 10/12/2026**

Este diretório é a memória técnica operacional do frontend desenvolvido
no **Google AI Studio Build Mode**. Ele registra responsabilidades,
conexões, decisões e regras de execução para impedir duplicação e
retrabalho.

## Estado conhecido

Conforme os relatórios apresentados pela Direção: - **NAV-01:**
executada no workspace do AI Studio; navegação superior profissional
removida, sidebar preservada e retorno contextual da Agenda
implementado. - **DOC-01:** quatro documentos incorporados; Architecture
e Component Catalog receberam registros pontuais da NAV-01. -
**Sincronização:** a última `main` verificada no GitHub permanece em
`db32b2cb`, anterior a NAV-01 e DOC-01. Não usar esse snapshot para
restaurar ou sobrescrever o workspace atual. - **Homologação
independente:** depende da comparação do próximo marco sincronizado com
o SHA anterior.

Os relatórios do agente são evidências declaradas; a homologação depende
de inspeção do diff após o push.

## Ordem de consulta

1.  `README.md`: autoridade das fontes e estado conhecido.
2.  `ARCHITECTURE.md`: navegação, camadas, estado e jornadas.
3.  `COMPONENT_CATALOG.md`: arquivos, responsabilidades, funções e
    consumidores.
4.  `MISSION_PROTOCOL.md`: método de missão, economia de contexto e
    marcos.
5.  `missions/PRO-01.md`: missão específica de recomposição do Dashboard
    profissional.

Consultar somente as seções pertinentes. Não ler todos os documentos
integralmente por rotina.

## Acesso às fontes

-   O agente só pode tratar como disponível o que estiver fisicamente no
    workspace atual, no repositório sincronizado ou explicitamente
    anexado e legível.
-   Não presumir acesso ao Google Drive, Manual Mestre, Marco Zero ou
    outras conversas.
-   Decisões institucionais necessárias devem ser reproduzidas no prompt
    com identificador, nome do documento, trecho aprovado e restrições.
-   Se faltar documento ou decisão, interromper somente a parte afetada;
    não reconstruir por inferência.
-   A `main` é o último estado enviado, não prova de equivalência com o
    workspace.

## Regra central

**Localizar antes de criar. Reutilizar antes de duplicar. Preservar
antes de substituir. Validar antes de declarar concluído.**

## Google AI Studio

O Build Mode usa componentes do Antigravity Agent e, segundo a
documentação oficial, mantém contexto de prompts anteriores e estado dos
arquivos, gerencia múltiplos arquivos e verifica alterações. Aproveitar
o contexto da conversa atual do projeto, mas confirmar os arquivos-alvo
antes de editar.

Managed Agents Quickstart descreve a Interactions API. A separação entre
contexto da conversa e estado do ambiente, a compactação em torno de 135
mil tokens e a telemetria `step.stop` são recursos desse fluxo de API;
não presumir que sejam limites ou métricas do Build Mode.

Annotation Mode pode ajudar a apontar uma região visual, mas não
substitui caminho de arquivo, componente e critério funcional. Skills
pré-instaladas no AI Studio Build são voltadas principalmente à Gemini
API; não instalá-las para tarefas React sem necessidade demonstrada.

O Build Mode oferece recursos full-stack, Node.js, Firebase e
integrações. Isso não autoriza ativar backend, autenticação, banco de
dados ou dependências nesta aplicação sem missão própria.

## Scripts conhecidos

Na última `main` examinada: - `npm run lint` executava `tsc --noEmit`
(verificação de tipos, não ESLint). - `npm run build` executava
`vite build`. - Não havia script `npm test`; `tsx` estava disponível
para testes `node:test`.

Conferir o `package.json` do workspace atual antes de executar comandos.

## Histórico v0.5

Atualiza o protocolo para distinguir Build Mode de Managed Agents API,
melhorar economia de contexto, validação proporcional e a missão PRO-01.
Esta atualização **não substitui** `ARCHITECTURE.md` nem
`COMPONENT_CATALOG.md`, pois esses arquivos receberam atualizações da
DOC-01 no workspace.
