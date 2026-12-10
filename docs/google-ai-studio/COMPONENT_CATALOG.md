# Catálogo de responsabilidades e reaproveitamento

**Personapp · Frontend Google AI Studio** · Versão 0.2 · Snapshot `main` / `db32b2cb` · **Leitura estática, não homologação**

> Este é um **registro de propriedade funcional**, não um catálogo de telas para refazer. Antes de desenvolver uma melhoria, procurar o componente, a ação e os consumidores existentes. O nome de um arquivo sugere sua função, mas não comprova sozinho o fluxo. As integrações abaixo foram identificadas em importações, chamadas ou declarações do código consultado; os cenários completos exigem validação em execução.

## 1. Regras para atualização do catálogo

- **Um dono por responsabilidade:** indicar onde a operação se origina e onde é representada. Um botão novo pode reutilizar a ação existente.
- **Não confundir ponto de entrada com fonte do estado:** a sidebar não é dona dos pacientes; a aba Mensagens não é dona das conversas.
- **Registrar dependências reais:** imports, funções, hooks, contextos, payloads e consumidores; se não foram inspecionados, declarar “a conferir”.
- **Preservar comportamentos maduros:** não substituir um componente apenas porque o layout será reorganizado.
- **Após mudança:** atualizar caminho, função, consumidor, novos subcomponentes, testes e motivo; retirar entradas obsoletas apenas com confirmação.

### Legenda

`E` = entrada/shell; `S` = estado compartilhado; `D` = regra de domínio; `V` = visualização; `C` = componente de composição. **Localizado** significa existência observada no código.

## 2. Núcleo transversal

| ID | Símbolo/arquivo | Papel | Consumidores/conexões principais | Diretriz |
|---|---|---|---|---|
| APP-01 | [`App.tsx`](../../src/app/App.tsx) | E · inicialização | `PersonappProvider` → `RoleBasedRouter` | **Não duplicar inicialização ou providers**. |
| APP-02 | [`RoleBasedRouter.tsx`](../../src/app/RoleBasedRouter.tsx) | E · seletor de ambientes + cabeçalho global + menu do paciente | `PatientWorkspace`, `ProfessionalWorkspace`, `SessionEngineWorkspace`, `AuthScreen` | **NAV-01 (workspace AI Studio, não sincronizado):** navegação superior profissional removida; cabeçalho global (`Personapp`, `Sair`, `handleSelectNav`) e navegação do paciente preservados. |
| APP-03 | [`NavigationContext.tsx`](../../src/app/NavigationContext.tsx) | S · navegação e contexto selecionado | `setWorkspace`, tabs, `openPatientDetail`, `openSessionRoom`, `openFloatingChat`, `openPatientDiary` | **Preservado sem modificação na NAV-01:** estado compartilhado e controladores (`professionalTab`, `setProfessionalTab`, `setWorkspace`, `setSessionViewMode`, `openSessionRoom`, `openPatientDetail`) verificados e intactos. |
| APP-04 | [`PersonappContext.tsx`](../../src/app/PersonappContext.tsx) | S · estado e ações da demonstração | Todos os domínios; dados compartilhados | Alto risco de regressão; mudanças pequenas e testes por jornada. |
| APP-05 | [`src/shared/api/queryCache.ts`](../../src/shared/api/queryCache.ts) | S · persistência de exemplo | `PersonappDataProvider` | `localStorage` **não é backend**; não usar dados reais. |
| APP-06 | [`memoryQueryCache.ts`](../../src/shared/api/memoryQueryCache.ts) | S · cache derivado | Consultas e métricas | Não criar um cache concorrente sem provar necessidade. |
| APP-07 | [`packages/core/src/types.ts`](../../packages/core/src/types.ts) | D · tipos centrais | Tipos reexportados em `src/entities/` | Evitar interfaces paralelas para o mesmo objeto. |
| APP-08 | [`src/mocks/index.ts`](../../src/mocks/index.ts) | Dados fictícios | Fontes de exemplo dos domínios | Não confundir com dados vindos de contas reais. |
| APP-09 | [`packages/ui-tokens/src/index.ts`](../../packages/ui-tokens/src/index.ts) | Identidade técnica atual | `src/shared/ui`, componentes de domínio | Divergente do design previamente discutido; nenhuma troca global sem decisão. |

## 3. Ambiente profissional

| ID | Componente/arquivo | Responsabilidade localizada | Entrada e consumidores | Preservar / verificar |
|---|---|---|---|---|
| PRO-01 | [`ProfessionalWorkspace.tsx`](../../src/features/clinical-dashboard/components/ProfessionalWorkspace.tsx) | **Shell e navegação principal única do profissional (sidebar recolhível)** | Renderizado pelo `RoleBasedRouter` | **Preservado sem edição na NAV-01:** `pro-main-sidebar`, `pro-sidebar-collapse-toggle`, recolhimento manual/automático, credenciais, badge de não lidas, cartão de horizonte temporal e atalhos (`Prescrever Atividade`, `Agenda de Sessões`). |
| PRO-02 | [`ProfessionalDashboardView.tsx`](../../src/features/clinical-dashboard/components/ProfessionalDashboardView.tsx) | Painel Hoje/Dashboard profissional | Chamado por `ProfessionalWorkspace` quando `professionalTab='dashboard'` | **PRO-01 (workspace AI Studio, não sincronizado):** recomposto com selo explícito F0 (sem alegação de criptografia), alinhamento semântico dos 4 KPIs e Radar CRM às fórmulas vigentes, deduplicação visual de alertas com o Radar, identificação do paciente de referência em Padrões de interação e equilíbrio espacial desktop/mobile; todas as ações (`financeiro`, `sessões`, `prontuário`, `chat`, `Ciente`) e componentes filhos (`DailyAgendaCard`, `ProductivityMetricsStrip`, `BilateralInviteCard`) preservados. |
| PRO-03 | [`ClinicalRecordView.tsx`](../../src/features/clinical-dashboard/components/ClinicalRecordView.tsx) | Diretório + visão detalhada do paciente | `ProfessionalWorkspace` quando `professionalTab='prontuario'` | Preservar modos `grid` / `detail` e seleção contextual. |
| PRO-04 | [`useClinicalRecord.ts`](../../src/features/clinical-dashboard/hooks/useClinicalRecord.ts) | Hook de composição da ficha | `ProfessionalWorkspace` | Não recriar estado de paciente selecionado em novo shell. |
| PRO-05 | [`ClinicalAnamnesisDocsPanel.tsx`](../../src/features/clinical-dashboard/components/ClinicalAnamnesisDocsPanel.tsx) | Painel clínico contextual | Verificar consumidores e permissões ao intervir | Não presumir que a ficha concede acesso irrestrito. |
| PRO-06 | [`ClinicalScalesAndPlanSection.tsx`](../../src/features/clinical-dashboard/components/ClinicalScalesAndPlanSection.tsx) | Escalas e planos representados na demonstração | Contexto da ficha; consumidores a confirmar na missão | Escopo clínico condicionado; não declarar instrumento validado. |

## 4. Ambiente pessoal e continuidade

| ID | Componente/arquivo | Responsabilidade localizada | Entrada e consumidores | Preservar / verificar |
|---|---|---|---|---|
| PES-01 | [`PatientWorkspace.tsx`](../../src/features/gamification/components/PatientWorkspace.tsx) | **Shell pessoal, seleção de tabs e navegação inferior** | Renderizado pelo `RoleBasedRouter` | Preservar conexões ao mudar nomes/destinos. |
| PES-02 | [`PatientGamificationView.tsx`](../../src/features/gamification/components/PatientGamificationView.tsx) | Trilha e visão de progresso pessoal | `PatientWorkspace` (`patientTab='trilha'`) | Não criar segunda jornada para renomear “Trilha”. |
| PES-03 | [`PatientActivitiesPanel.tsx`](../../src/features/gamification/components/PatientActivitiesPanel.tsx) | Lista/execução de atividades | `PatientWorkspace` (`patientTab='atividades'`) | Mantém conexão com `completeInteractiveActivity` e subaba diário. |
| PES-04 | [`usePatientTrail.ts`](../../src/features/gamification/hooks/usePatientTrail.ts) | Composição de tarefas, vínculos e trajetória | `PatientWorkspace` | Reutilizar seleção de profissional e atividade. |
| PES-05 | [`PatientPrivacyPanel.tsx`](../../src/features/gamification/components/PatientPrivacyPanel.tsx) | Privacidade e vínculos | `PatientWorkspace` (`privacidade`) | Respeitar `togglePrivacyPermission`, `revokeProfessionalLink`. |
| PES-06 | [`ProfessionalDiscoveryView.tsx`](../../src/features/scheduling/components/ProfessionalDiscoveryView.tsx) | Descoberta de profissionais | `PatientWorkspace` (`profissionais`) | Não criar outra vitrine dentro de Conexões sem revisar este arquivo. |
| PES-07 | [`ConfidentialDiaryView.tsx`](../../src/features/confidential-diary/components/ConfidentialDiaryView.tsx) | Diário pessoal | Navegação contextual e atividades | Diário privado por padrão; compartilha-se conteúdo específico, não a totalidade. |
| PES-08 | [`EthicalSosModal.tsx`](../../src/features/gamification/components/EthicalSosModal.tsx) | Interface de apoio/SOS demonstrativa | Aberta por `PatientWorkspace` | Não descrever como serviço emergencial monitorado. |
| PES-09 | [`PatientHealthWalletView.tsx`](../../src/features/financial-accounting/fiscal-vault/components/PatientHealthWalletView.tsx) | Carteira visual do paciente | `PatientWorkspace` (`carteira`) | Reposicionar sem criar segunda carteira financeira. |

## 5. Jornadas que conectam os ambientes

| ID | Dono visual canônico | Regras/estado compartilhado | Outros pontos de acesso | Proibição de duplicação |
|---|---|---|---|---|
| JOR-01 | [`MessagesHubView.tsx`](../../src/features/smart-chat/components/MessagesHubView.tsx) | `smartChatThreads` + [`smartChatLogic.ts`](../../packages/core/src/smartChatLogic.ts) | `PatientWorkspace`, `ProfessionalWorkspace`, `SmartChatFloatingWidget` | Uma central, dois papéis; não criar segundo histórico. |
| JOR-02 | [`SmartChatComposer.tsx`](../../src/features/smart-chat/components/SmartChatComposer.tsx) | Ações de mensagem integradas ao hub | `MessagesHubView` | Compositor não cria nova conversa por conta própria. |
| JOR-03 | [`SmartChatFloatingWidget.tsx`](../../src/features/smart-chat/components/SmartChatFloatingWidget.tsx) | Acesso de contexto à comunicação | `RoleBasedRouter`, `NavigationContext.openFloatingChat` | Widget é atalho, não módulo concorrente. |
| JOR-04 | [`SessionEngineWorkspace.tsx`](../../src/features/session-engine/components/SessionEngineWorkspace.tsx) | `clinicalSessions` + [`sessionEngineLogic.ts`](../../packages/core/src/sessionEngineLogic.ts) | `RoleBasedRouter` (`workspace='atendimento'`), ambos os ambientes | Não recriar agenda ao mudar o menu. **NAV-01 (workspace AI Studio, não sincronizado):** incluído botão contextual `Voltar ao Espaço Profissional` no Nível 1 da Agenda quando `isProfessional` está ativo, preservando `professionalTab` de origem. |
| JOR-05 | [`SessionAgendaCalendarView.tsx`](../../src/features/session-engine/components/SessionAgendaCalendarView.tsx) | Visão de calendário | `SessionEngineWorkspace` | Um calendário canônico de agenda demonstrativa. |
| JOR-06 | [`ActivityBuilder.tsx`](../../src/features/therapeutic-activities/components/ActivityBuilder.tsx) | Modal de prescrição de atividade fictícia | `ProfessionalWorkspace`, `assignNewTask` | Não gerar segundo editor no prontuário ou no chat. |
| JOR-07 | [`InteractivePlayer.tsx`](../../src/features/therapeutic-activities/components/InteractivePlayer.tsx) | Execução de atividade interativa | Consumidores específicos a verificar na missão | Reutilizar antes de criar novo executor. |
| JOR-08 | [`BilateralInviteCard.tsx`](../../src/features/scheduling/components/BilateralInviteCard.tsx) | Apresentação de convites | Regras em [`ethicalDiscoveryInviteLogic.ts`](../../packages/core/src/ethicalDiscoveryInviteLogic.ts) | Contato e convite não são sinônimos de vínculo ativo. |
| JOR-09 | [`AnamnesisExecutionModal.tsx`](../../src/features/anamnesis/components/AnamnesisExecutionModal.tsx) | Execução de anamnese | `PatientWorkspace`, ações de anamnese do contexto | Não espalhar diferentes formulários paralelos sem contrato. |
| JOR-10 | [`ProfessionalFinancialSuite.tsx`](../../src/features/financial-accounting/components/ProfessionalFinancialSuite.tsx) | Módulo financeiro profissional | `ProfessionalWorkspace`, [`financialAccountingLogic.ts`](../../packages/core/src/financialAccountingLogic.ts) | Não confundir registro de recebimento com conciliação bancária. |

## 6. Mapa de ações que um agente deve procurar antes de criar outra

| Se a missão pedir… | Procurar primeiro… | Checar o consumidor oposto… |
|---|---|---|
| “criar uma conversa” | `MessagesHubView`, `SmartChatComposer`, `PersonappContext`, `smartChatLogic` | Ambos os papéis e o widget flutuante. |
| “adicionar uma atividade” | `ActivityBuilder`, `assignNewTask`, `PatientActivitiesPanel` | Edição pelo profissional e recepção pelo paciente. |
| “alterar agendamento” | `SessionEngineWorkspace`, `NavigationContext`, `sessionEngineLogic` | Agenda nos dois papéis, status e retorno. |
| “refazer Minha Jornada” | `PatientGamificationView`, `PatientActivitiesPanel`, `usePatientTrail` | Dependência da prescrição profissional e do diário. |
| “criar Conexões” | `PatientPrivacyPanel`, `ProfessionalDiscoveryView`, `ethicalDiscoveryInviteLogic` | Estado do convite, vínculo e visibilidade profissional. |
| “ajustar ficha do paciente” | `ClinicalRecordView`, `useClinicalRecord`, `selectedClinicalPatientId` | Dados e permissões originados do vínculo e da conta pessoal. |
| “remover menu profissional” | `RoleBasedRouter` e `ProfessionalWorkspace` | Sidebar, sessão, navegação mobile, foco e retorno. |

## 7. Ficha obrigatória de componente novo ou modificado

Copiar este bloco somente para o registro do componente efetivamente alterado, **não** para todos os componentes:

```text
ID:
Responsabilidade canônica (uma frase):
Arquivo e exportação:
Entrada(s)/consumidor(es):
Ações e dados recebidos:
Estado compartilhado e permissão:
Outros ambientes afetados:
O que foi reutilizado:
O que foi alterado ou removido:
Por que não havia solução existente suficiente:
Teste(s) de integração e interface:
Commit e missão:
Status: localizado / testado / homologado / condicionado
```

**Inventário completo:** consultar a árvore do commit da `main`. Não transformar esta lista de componentes-chave em prova de que os demais arquivos foram auditados exaustivamente.

### Registros preenchidos — NAV-01 (workspace Google AI Studio · não sincronizado)

```text
ID: APP-02
Responsabilidade canônica (uma frase): Selecionar o workspace por papel, manter o cabeçalho global e renderizar a navegação superior exclusivamente para o paciente.
Arquivo e exportação: src/app/RoleBasedRouter.tsx (RoleBasedRouter)
Entrada(s)/consumidor(es): src/app/App.tsx; renderiza AuthScreen, PatientWorkspace, ProfessionalWorkspace, SessionEngineWorkspace e SmartChatFloatingWidget.
Ações e dados recebidos: usePersonapp() (state, activeRole, workspace, setWorkspace, patientTab, setPatientTab, setProfessionalTab, setClinicalViewMode, setSessionViewMode, isAuthenticated, logout).
Estado compartilhado e permissão: Consome NavigationContext e PersonappContext sem criar novo estado ou alterar permissões.
Outros ambientes afetados: Profissional (remoção da navegação superior redundante); Paciente (preservado sem alteração funcional).
O que foi reutilizado: handleSelectNav (retorno pela marca Personapp e navegação do paciente), PATIENT_NAV, cabeçalho global e botão Sair.
O que foi alterado ou removido: Removida constante PROFESSIONAL_NAV, desestruturação não utilizada de professionalTab e currentNavList; <nav> desktop e <select> mobile condicionados exclusivamente a isPatient.
Por que não havia solução existente suficiente: Existiam duas navegações profissionais concorrentes (topo em RoleBasedRouter e sidebar em ProfessionalWorkspace).
Teste(s) de integração e interface: npm run lint (0 erros), npm run build (ok), 64/64 testes unitários (tsx --test), E2E em navegador (playwright-cli) verificando header nav = 0 e header select = 0 no profissional, 320/390/768/1024/1440 px com overflowPx = 0 e navegação intacta do paciente.
Commit e missão: NAV-01 (workspace Google AI Studio, pós-db32b2cb; ainda não sincronizado com GitHub).
Status: testado (homologação independente pendente)
```

```text
ID: JOR-04
Responsabilidade canônica (uma frase): Orquestrar a visualização da Agenda de Sessões (Nível 1) e da Sala Polimórfica de Atendimento (Nível 2) para paciente e profissional, com retorno coerente ao espaço de origem.
Arquivo e exportação: src/features/session-engine/components/SessionEngineWorkspace.tsx (SessionEngineWorkspace)
Entrada(s)/consumidor(es): src/app/RoleBasedRouter.tsx quando workspace === 'atendimento'.
Ações e dados recebidos: usePersonapp() (incluindo setWorkspace, sessionViewMode, setSessionViewMode, openPatientDetail, estado de sessões e financeiro).
Estado compartilhado e permissão: Reutiliza NavigationContext.setWorkspace('profissional') sem duplicar professionalTab nem alterar permissões.
Outros ambientes afetados: Profissional (retorno contextual da Agenda ao espaço profissional); Paciente (inalterado, renderização condicionada a isProfessional).
O que foi reutilizado: setWorkspace('profissional'), ícone ChevronLeft e padrão visual do botão back-to-agenda-btn já existente no arquivo.
O que foi alterado ou removido: Adicionado botão contextual "Voltar ao Espaço Profissional" (data-testid="back-to-pro-workspace-btn") acima de SessionAgendaCalendarView somente quando isProfessional está ativo.
Por que não havia solução existente suficiente: Após remover a navegação superior profissional em RoleBasedRouter.tsx, a tela de Agenda (Nível 1) ficou sem controle visual explícito de retorno preservando a aba profissional de origem (enquanto o clique na marca Personapp retorna ao Dashboard).
Teste(s) de integração e interface: npm run lint (0 erros), npm run build (ok), 64/64 testes unitários (tsx --test), E2E em navegador (playwright-cli) confirmando ida da aba Mensagens -> Agenda -> Sala -> Voltar para Agenda -> Voltar ao Espaço Profissional (preservando Mensagens) e ausência do botão na Agenda do paciente.
Commit e missão: NAV-01 (workspace Google AI Studio, pós-db32b2cb; ainda não sincronizado com GitHub).
Status: testado (homologação independente pendente)
```

### Registro preenchido — TRUST-01 / Tela de Login e Cadastro (workspace Google AI Studio · não sincronizado)

```text
ID: AUTH-01
Responsabilidade canônica (uma frase): Apresentar entrada (e-mail e acesso social demonstrativo F0), cadastro progressivo em 3 etapas com barra de progresso, recuperação simulada de acesso e consentimento LGPD explícito com transparência sobre persistência local.
Arquivo e exportação: src/features/auth/components/AuthScreen.tsx (AuthScreen), src/features/auth/hooks/useAuthForm.ts (useAuthForm), src/features/auth/services/authService.ts (authService), packages/core/src/personappLogic.ts (validateLoginInput, validateSignupStep, validateSignupInput, validatePasswordResetInput).
Entrada(s)/consumidor(es): src/app/RoleBasedRouter.tsx quando !isAuthenticated.
Ações e dados recebidos: usePersonapp() (state, loginAsRole, completeOnboarding) e regras puras de validação em packages/core/src/personappLogic.ts.
Estado compartilhado e permissão: Não cria estado global paralelo nem altera autenticação real (mantém acesso demonstrativo F0 via localStorage).
Outros ambientes afetados: Apenas porta de entrada anterior à seleção de workspace (Paciente e Profissional preservados intactos após entrada).
O que foi reutilizado: authService, validateLoginInput, validateSignupInput, quickLoginAs (login demonstrativo 1 clique), Avatar, MoodMascot e TherapeuticBuddy.
O que foi alterado ou removido: Removidas promessas não comprovadas de criptografia E2E; alterado padrão de privacyAccepted de true para false; adicionados selo e aviso explícito de protótipo F0, opções de acesso social simulado (Google e Apple em F0), fluxo progressivo de cadastro em 3 etapas com barra de progresso (role="progressbar", 33%/67%/100%, navegação Voltar/Continuar e validação por etapa), modal acessível de Termos de Uso e Política de Privacidade (LGPD), fluxo inline "Esqueci minha senha" (simulado em F0), botões mostrar/ocultar senha, campo Confirmar senha no cadastro, destaque de erro por campo e responsividade 320–1440 px.
Por que não havia solução existente suficiente: A tela anterior pré-marcava aceite LGPD, prometia segurança E2E não implementada, não oferecia acesso social demonstrativo e concentrava todos os campos de cadastro em uma única etapa longa.
Teste(s) de integração e interface: npm run lint (0 erros), npm run build (ok), 64/64 testes unitários (tsx --test, incluindo validateSignupStep para etapas 1/2/3 e fluxo social com LGPD obrigatório), E2E em navegador (playwright-cli) verificando acesso social Google/Apple (Paciente e Profissional), cadastro progressivo em 3 etapas por e-mail e por social, modal LGPD, ausência de erro prematuro na etapa 3 e overflowPx = 0 em 320/390/768/1024/1440 px.
Commit e missão: TRUST-01 / Tela de Login e Cadastro Progressivo (workspace Google AI Studio, pós-db32b2cb; ainda não sincronizado com GitHub).
Status: testado (homologação independente pendente)
```

### Registros preenchidos — PRO-01 (workspace Google AI Studio · não sincronizado)

```text
ID: PRO-02
Responsabilidade canônica (uma frase): Apresentar o Dashboard Profissional com visão executiva, Agenda Viva, Radar CRM, Atualizações recentes, Padrões de interação, Produtividade e Convites Bilaterais alinhados às fórmulas e dados vigentes do cenário F0.
Arquivo e exportação: src/features/clinical-dashboard/components/ProfessionalDashboardView.tsx (ProfessionalDashboardView)
Entrada(s)/consumidor(es): src/features/clinical-dashboard/components/ProfessionalWorkspace.tsx quando professionalTab === 'dashboard'.
Ações e dados recebidos: primaryPatientName, selectedPatientId, alerts, sessions, accounts, peakPeriodLabel, preferredFormatLabel, onMarkAlertRead, onOpenPatientRecord, onOpenLiveRoom, onOpenSessions, onOpenFinance, onOpenPatientChat, onNotify; hooks usePersonappData, useFinancialMetrics e useSmartChatFleetMetrics; funções puras calculateErpCrmKpis, buildCrmPriorityRadar e formatBrlShort.
Estado compartilhado e permissão: Somente leitura dos contextos existentes e disparo dos callbacks recebidos; nenhum estado global paralelo, hook ou permissão criada.
Outros ambientes afetados: Nenhum (ambiente do paciente, sidebar profissional da NAV-01, Agenda e Financeiro preservados intactos).
O que foi reutilizado: DailyAgendaCard, ProductivityMetricsStrip, BilateralInviteCard, calculateErpCrmKpis, buildCrmPriorityRadar, formatBrlShort, useFinancialMetrics, useSmartChatFleetMetrics e todos os callbacks de navegação.
O que foi alterado ou removido: Removida frase não comprovada "Prontuários protegidos por sigilo e criptografia" e ícone Lock; incluído indicador "Ambiente demonstrativo (F0) · Cenário fictício"; KPI 2 ajustado para quantidades diretas (sessões, faltas e créditos consumidos, sem afirmar Taxa de Ocupação); KPI 3 renomeado para "Conclusão de atividades" com legenda fiel ("Média por paciente · tarefas ativas não arquivadas", sem "7 dias"); KPI 4 com "Estimativa demonstrativa ... (não é cobrança)"; subtítulo do Radar CRM ajustado para "Sinais e pendências que podem exigir revisão"; Atualizações recentes extraídas para seção própria com deduplicação visual frente ao Radar CRM; Padrões de interação em seção dedicada identificando primaryPatientName sem interpretação clínica; composição em CSS Grid 12 colunas (row-span-3 no Radar em lg+) eliminando vazio visual no desktop e preservando ordem 1–7 no mobile.
Por que não havia solução existente suficiente: A composição anterior continha promessa não verificada de criptografia, rótulos divergentes das fórmulas de erpCrmCockpitLogic.ts, duplicação do alerta de sono de Lucas entre Radar e Atualizações, ausência de identificação do paciente nos Padrões de interação e vazio vertical no desktop sob a Agenda Viva.
Teste(s) de integração e interface: npm run lint (0 erros), npm run build (ok), 18/18 testes unitários (npx --yes tsx --test src/features/clinical-dashboard/utils/erpCrmCockpitLogic.test.ts packages/core/src/clinicalJourneyLogic.test.ts packages/core/src/sessionEngineLogic.test.ts), inspeção visual antes/depois em navegador (playwright-cli, 1440x900 e 390x844, 0 erros de console), responsividade 320/390/768/1024/1440 px com overflowPx = 0 e cliques funcionais nos 4 KPIs, Agenda Viva, Radar CRM, Ciente, Produtividade, NAV-01 e navegação do paciente.
Commit e missão: PRO-01 (workspace Google AI Studio, pós-db32b2cb; ainda não sincronizado com GitHub).
Status: testado (homologação independente pendente)
```

```text
ID: PRO-07
Responsabilidade canônica (uma frase): Exibir indicadores derivados do Motor de Sessões (comparecimento, proporção online/presencial, tempo de atendimentos concluídos e demanda por paciente) com acesso direto ao prontuário.
Arquivo e exportação: src/features/session-engine/components/ProductivityMetricsStrip.tsx (ProductivityMetricsStrip)
Entrada(s)/consumidor(es): src/features/clinical-dashboard/components/ProfessionalDashboardView.tsx (reexportado por src/features/session-engine/index.ts).
Ações e dados recebidos: sessions, accounts, onSelectPatientRecord; funções puras computeSessionProductivityMetrics e formatSignedMinutes de packages/core/src/index.ts.
Estado compartilhado e permissão: Componente puramente apresentacional sobre props recebidas; não cria estado nem altera fórmulas.
Outros ambientes afetados: Nenhum.
O que foi reutilizado: computeSessionProductivityMetrics, formatSignedMinutes, data-testid existentes (metric-attendance-rate, metric-monthly-hours) e lista clicável de pacientes.
O que foi alterado ou removido: Alterado exclusivamente o rótulo do terceiro indicador de "Horas Trabalhadas no Mês" para "Tempo de atendimentos concluídos" e sua legenda para "{metrics.monthlyMinutesDelivered} min somados nas sessões concluídas disponíveis no cenário (sem filtro mensal)", refletindo exatamente a fórmula vigente sem sugerir filtro mensal inexistente.
Por que não havia solução existente suficiente: A função computeSessionProductivityMetrics soma todos os minutos de sessões concluídas disponíveis sem recorte por mês calendário, gerando divergência semântica com o rótulo anterior.
Teste(s) de integração e interface: npm run lint (0 erros), npm run build (ok), sessionEngineLogic.test.ts aprovado no conjunto 18/18 e verificação visual/clique em navegador (playwright-cli) abrindo o prontuário do paciente selecionado.
Commit e missão: PRO-01 (workspace Google AI Studio, pós-db32b2cb; ainda não sincronizado com GitHub).
Status: testado (homologação independente pendente)
```

## 8. Histórico de alterações do catálogo

| Versão | Data | Base de referência | Alteração | Situação |
|---|---|---|---|---|
| 0.2 | 10/12/2026 | `main` / `db32b2cb` | Catálogo inicial de responsabilidades e reaproveitamento (análise estática). | Base incorporada em `docs/google-ai-studio/`. |
| 0.2 (DOC-01 / registro NAV-01) | 10/12/2026 | `main` / `db32b2cb` (pré-NAV-01) + workspace AI Studio local | Atualização pontual de `APP-02`, `APP-03`, `PRO-01`, `JOR-04` e inclusão das fichas da Seção 7 para os dois arquivos de código editados na NAV-01 (`RoleBasedRouter.tsx` e `SessionEngineWorkspace.tsx`). | **Executada no workspace; não sincronizada com GitHub; homologação independente pendente.** |
| 0.2 (registro TRUST-01 / AuthScreen) | 10/12/2026 | `main` / `db32b2cb` (pré-alterações) + workspace AI Studio local | Inclusão e atualização da ficha `AUTH-01` na Seção 7 registrando adequações de `AuthScreen.tsx`, `useAuthForm.ts`, `authService.ts` e `personappLogic.ts` (opt-in LGPD explícito, transparência F0, acesso social demonstrativo Google/Apple, cadastro progressivo em 3 etapas com barra de progresso, modal legal, recuperação simulada e responsividade). | **Executada no workspace; não sincronizada com GitHub; homologação independente pendente.** |
| 0.2 (registro PRO-01 / Dashboard Profissional) | 10/12/2026 | `main` / `db32b2cb` (pré-alterações) + workspace AI Studio local | Atualização pontual de `PRO-02` e inclusão das fichas da Seção 7 (`PRO-02` e `PRO-07`) para `ProfessionalDashboardView.tsx` e `ProductivityMetricsStrip.tsx`, preservando fórmulas, dados e módulos protegidos. | **Executada no workspace; não sincronizada com GitHub; homologação independente pendente.** |
