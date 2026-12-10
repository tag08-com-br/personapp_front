# PERSONAPP --- CICLO 02

## PRO-01 \| Recomposição do Dashboard profissional existente

**Prioridade:** P1 · Qualidade da experiência profissional\
**Ambiente:** Google AI Studio Build Mode · F0 demonstrativa\
**Tipo:** Evolução de componentes existentes\
**Limite:** não reconstruir o Dashboard nem criar módulos paralelos.

## 0. Base e preparação

O workspace atual do Google AI Studio recebeu, segundo os relatórios da
Direção: - NAV-01: navegação superior profissional removida; sidebar
preservada; retorno contextual da Agenda implementado. - DOC-01:
documentação incorporada; Architecture e Component Catalog atualizados.

A última `main` conhecida do GitHub é `db32b2c`, anterior a essas
entregas. **Não usar esse snapshot para restaurar ou sobrescrever o
workspace.**

Antes de editar: 1. Confirmar os quatro documentos em
`docs/google-ai-studio/`. 2. Ler apenas as seções pertinentes de README,
Architecture, Component Catalog e Mission Protocol. 3. Confirmar que
NAV-01 continua presente. 4. Conferir os arquivos-alvo e o
`package.json` atuais. 5. Capturar o Dashboard atual em desktop e
mobile.

Se houver divergência material no workspace, registrar e interromper
somente a parte afetada.

## 1. Objetivo

Transformar o Dashboard existente em uma visão profissional mais clara,
hierarquizada e madura, preservando funcionalidades, cálculos, ações e
componentes já construídos.

**Não criar outro Dashboard. Não reconstruir módulos existentes.**

## 2. Inventário real e reaproveitamento

As referências foram encontradas na `main` `db32b2c`; confirmar os
mesmos símbolos no workspace atual.

  ----------------------------------------------------------------------------------------------------------------------------
  Arquivo                                                                      Responsabilidade        Decisão
                                                                               existente               
  ---------------------------------------------------------------------------- ----------------------- -----------------------
  `src/features/clinical-dashboard/components/ProfessionalDashboardView.tsx`   Composição do           Arquivo principal da
                                                                               Dashboard, KPIs,        recomposição.
                                                                               Agenda, Radar,          
                                                                               atualizações, padrões   
                                                                               de interação,           
                                                                               produtividade e         
                                                                               convite.                

  `src/features/clinical-dashboard/components/ProfessionalWorkspace.tsx`       Sidebar, navegação,     Preservar; não editar
                                                                               carregamento dos        nesta missão.
                                                                               módulos e dados         
                                                                               enviados ao Dashboard.  

  `src/features/scheduling/components/DailyAgendaCard.tsx`                     Compromissos, situação, Reutilizar; não
                                                                               modalidade, prontuário, reconstruir.
                                                                               sessão e badges         
                                                                               contextuais.            

  `src/features/session-engine/components/ProductivityMetricsStrip.tsx`        Comparecimento,         Ajustar somente os
                                                                               modalidades, minutos e  rótulos temporais.
                                                                               distribuição por        
                                                                               paciente.               

  `src/features/clinical-dashboard/utils/erpCrmCockpitLogic.ts`                Cálculos dos KPIs,      Somente leitura.
                                                                               contexto da Agenda e    
                                                                               geração/ordenação do    
                                                                               Radar.                  

  `src/features/scheduling/components/BilateralInviteCard.tsx`                 Convites por link,      Preservar
                                                                               código, QR Code,        integralmente.
                                                                               validação e aceite.     
  ----------------------------------------------------------------------------------------------------------------------------

Consultar somente quando necessário: -
`src/features/clinical-dashboard/hooks/useClinicalRecord.ts` -
`src/features/financial-accounting/hooks/useFinancialMetrics.ts` -
`src/features/smart-chat/hooks/useSmartChatMetrics.ts` -
`packages/core/src/clinicalJourneyLogic.ts` -
`packages/core/src/sessionEngineLogic.ts` -
`src/mocks/sessionMocks.ts` - `src/mocks/activitiesMocks.ts` -
`src/mocks/clinicalMocks.ts` -
`src/features/clinical-dashboard/utils/erpCrmCockpitLogic.test.ts`

Não fazer auditoria geral do projeto.

## 3. Correções fundamentadas no código

### 3.1. Cabeçalho e data

O Dashboard apresenta sexta-feira, 04/12/2026. Os dados demonstrativos
de sessões e o horizonte profissional também usam 04/12/2026.

-   Preservar essa data como referência fixa do cenário fictício.
-   Identificar o ambiente como demonstrativo.
-   Remover a afirmação "Prontuários protegidos por sigilo e
    criptografia", pois a implementação não comprova essa garantia.
-   Não usar data dinâmica nem alterar os mocks.

### 3.2. Financeiro

O KPI atual usa `useFinancialMetrics`, `calculateErpCrmKpis` e
`formatBrlShort`.

Preservar receita líquida, valores a receber, provisão fiscal e acesso
ao Financeiro. Não duplicar hooks nem cálculos.

### 3.3. Sessões e faltas

`occupancyRatePct` em `erpCrmCockpitLogic.ts` é calculado sobre todas as
sessões recebidas, subtraindo somente faltas. Não filtra apenas sessões
encerradas e não representa uma taxa validada de ocupação ou
comparecimento.

-   Não exibir esse percentual como ocupação ou comparecimento.
-   Usar `totalSessionsInCycle` e `noShowCount` para apresentar
    quantidades.
-   Preservar créditos consumidos e acesso à Agenda.
-   Não alterar fórmula, estados ou dados.

### 3.4. Atividades

`averageEngagementPct` é a média dos percentuais de tarefas concluídas
por paciente, considerando tarefas ativas não arquivadas de
`primaryTasks` e `secondaryTasks`. Não existe filtro de sete dias,
embora a legenda atual diga "Média geral de atividades (7 dias)".

-   Usar rótulo como "Conclusão média de atividades".
-   Explicar que é uma média por paciente sobre tarefas ativas não
    arquivadas.
-   Preservar total concluído, total ativo e pacientes acompanhados.
-   Não sugerir melhora clínica.
-   Não alterar fórmula nem criar filtro temporal.

### 3.5. Atenção fora de sessão

`useSmartChatFleetMetrics` já agrega tempo de conversas e estimativa
administrativa.

Preservar duração, paciente com maior consumo e acesso à conversa.
Deixar explícito que impacto financeiro é estimativa demonstrativa, não
cobrança confirmada. Não alterar fórmulas ou limites.

### 3.6. Agenda Viva

`DailyAgendaCard.tsx` já apresenta horário, paciente, modalidade,
situação, prontuário, entrada na sessão e badges financeiros, de
atividade e anamnese.

O tipo `ScheduledSlot` não contém data; os slots demonstrativos
pertencem ao cenário de 04/12/2026.

Preservar componente, ordem, dados e ações. Não inventar filtro de data
ou uma nova Agenda.

### 3.7. Radar CRM

`buildCrmPriorityRadar` reúne sinais SOS, consumo de chat, informações
clínicas/anamnese, pendências financeiras e renovação de pacotes. Ordena
por severidade e categoria e limita a cinco itens.

O subtítulo atual diz "Ações prioritárias ordenadas por impacto clínico
e financeiro", mas essa não é a regra implementada.

-   Usar descrição fiel, como "Sinais e pendências que podem exigir
    revisão".
-   Preservar severidade, ordenação, limite, categorias e ações.
-   Melhorar a leitura visual sem alterar a ordem.
-   Não criar algoritmo, reclassificar gravidade ou dividir listas de
    modo que mude a priorização.

### 3.8. Atualizações recentes

Preservar alertas não lidos, contador, limite de exibição e ação de
marcar ciência. Verificar duplicação com o Radar; se a mesma ocorrência
aparecer duas vezes, evitar duplicação somente na apresentação, sem
alterar a fonte de dados ou a regra de prioridade.

### 3.9. Padrões de interação

`ProfessionalWorkspace.tsx` calcula
`computeProfessionalEngagementInsights(state.insightsVault, state.patient.id)`
e passa `primaryPatientName`, `peakPeriodLabel` e `preferredFormatLabel`
ao Dashboard.

Esses padrões são do paciente principal da demonstração
(`state.patient`), não da carteira inteira e não necessariamente do
paciente selecionado na ficha.

-   Agrupar horário ativo e formato preferido em uma seção própria.
-   Identificar explicitamente o paciente de referência pelo
    `primaryPatientName`.
-   Apresentar como padrões de interação registrados, sem interpretação
    clínica.
-   Preservar fonte e estado vazio.
-   Não trocar para `bundle.patient` ou `selectedClinicalPatientId` por
    inferência.

### 3.10. Produtividade

`ProductivityMetricsStrip.tsx` usa `computeSessionProductivityMetrics`
de `packages/core/src/sessionEngineLogic.ts`.

A taxa de comparecimento considera sessões concluídas e faltas. A
proporção online/presencial considera a lista recebida.
`monthlyMinutesDelivered` soma sessões concluídas recebidas, sem filtro
explícito do mês.

-   Preservar cálculos e distribuição por paciente.
-   Substituir "Horas Trabalhadas no Mês" por "Tempo de atendimentos
    concluídos" ou equivalente.
-   Explicar que a soma considera sessões concluídas disponíveis no
    cenário, sem afirmar filtro mensal.
-   Não criar recorte temporal nem novo indicador.

### 3.11. Convites

Preservar `BilateralInviteCard` e o fluxo completo de link, código, QR
Code, validação e aceite. Mantê-lo em posição secundária/ao final da
hierarquia. A eventual transferência para Pacientes fica para outra
missão.

## 4. Composição esperada

Reorganizar a tela existente nesta ordem de leitura:

1.  Cabeçalho com título e identificação do cenário demonstrativo.
2.  Quatro indicadores existentes, com semântica correta.
3.  Área principal: Agenda Viva e Radar CRM, aproveitando a grade
    existente.
4.  Atualizações recentes, sem duplicação.
5.  Padrões de interação identificados com o paciente de referência.
6.  Indicadores de produtividade.
7.  Convites bilaterais em posição secundária.

Melhorar alinhamento, espaçamento, proporção, hierarquia, legibilidade e
responsividade. Não transformar cada informação em novo card; evitar
card dentro de card, excesso de bordas e ações repetidas.

Não introduzir nova paleta, fonte, biblioteca, animação ou dependência.
Respeitar o Design System existente.

## 5. Arquivos autorizados

### EDITAR

1.  `src/features/clinical-dashboard/components/ProfessionalDashboardView.tsx`
    -   Reorganizar composição.
    -   Corrigir textos e semântica dos indicadores.
    -   Separar visualmente Radar, atualizações e padrões de interação
        sem duplicar lógica.
2.  `src/features/session-engine/components/ProductivityMetricsStrip.tsx`
    -   Corrigir apenas nomenclatura temporal e texto explicativo.
    -   Preservar cálculos, propriedades, ações e estrutura funcional.

### INSPECIONAR, NÃO ALTERAR

`ProfessionalWorkspace.tsx`, `DailyAgendaCard.tsx`,
`erpCrmCockpitLogic.ts` e testes, `BilateralInviteCard.tsx`, hooks
financeiros/de mensagens, funções do `packages/core` e mocks citados.

### PROTEGIDOS

NAV-01, sidebar, NavigationContext, navegação pessoal, Prontuário,
Agenda, Mensagens, Financeiro, estado central, tipos, regras
clínicas/financeiras e dados demonstrativos.

Não criar arquivos novos. Se for indispensável editar qualquer outro
arquivo, interromper essa parte e justificar antes de ampliar o escopo.

## 6. Restrições

-   Não criar outro Dashboard, módulo, hook, contexto ou estado.
-   Não alterar fórmulas, regras de prioridade, dados ou tipos.
-   Não alterar sidebar, NAV-01 ou navegação do paciente.
-   Não mover funcionalidades para outros menus.
-   Não refatorar `PersonappContext.tsx`.
-   Não instalar dependências.
-   Não ativar backend, Firebase, autenticação ou integrações reais.
-   Não declarar segurança, criptografia ou conformidade não
    comprovadas.
-   Não fazer push, merge ou publicação.

## 7. Validação

### Visual

Inspecionar o preview real: - Desktop: 1440 × 900. - Mobile: 390 ×
844. - Verificar também 320, 768 e 1024 px quanto a overflow, cortes,
sobreposição e hierarquia.

Gerar capturas antes/depois em 1440 × 900 e 390 × 844.

### Funcional

Confirmar indicadores e destinos, Agenda, prontuário, sessão, ações do
Radar, marcar ciência, padrões de interação, produtividade, abertura de
paciente e fluxo de convites. Confirmar NAV-01 e navegação pessoal
intactas.

### Técnica

Conferir o `package.json` atual antes de executar.

Na última `main` examinada: - `npm run lint` = `tsc --noEmit` (tipos,
não ESLint). - `npm run build` = `vite build`. - Não havia `npm test`;
`tsx` estava disponível.

Executar lint, build e testes existentes pertinentes a
`erpCrmCockpitLogic`, `clinicalJourneyLogic` e `sessionEngineLogic`, se
disponíveis. Não instalar ferramentas nem criar infraestrutura de
testes. Relatar o que não foi executado.

## 8. Documentação e entrega

Atualizar somente os trechos pertinentes de `ARCHITECTURE.md` e
`COMPONENT_CATALOG.md`. Não recriar documentos.

Entregar relatório conciso com arquivos alterados, componentes
preservados, ajustes realizados, fórmulas mantidas, testes, capturas,
pendências, documentação e consumo de tokens/créditos somente se a
ferramenta exibir medição.

## 9. Controle

Esta é a PRO-01 do Ciclo 02. A PRO-02 não começa automaticamente.
Executar no workspace atual; não restaurar a `main` antiga. Não fazer
push, merge ou publicação sem autorização.

**Aceite:** o Dashboard existente apresenta hierarquia profissional e
informações semanticamente corretas, preservando capacidades maduras sem
novos módulos, dependências, fórmulas ou estados paralelos.
