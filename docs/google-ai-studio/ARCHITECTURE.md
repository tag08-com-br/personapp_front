# Arquitetura viva do frontend · Google AI Studio

**Personapp | Arquitetura de implementação, navegação e jornadas conectadas**  
**Edição documental:** 0.3 · 10 de dezembro de 2026 · **Situação:** proposta para revisão, sem autorização de alteração de código.

| Controle | Valor |
|---|---|
| Repositório | [`tag08-com-br/personapp_front`](https://github.com/tag08-com-br/personapp_front) |
| Base examinada | `main` — `db32b2cb4f72ef62c63f92ce159e4605bd3b2b1b` |
| Tecnologia | React 19, TypeScript, Vite 8, Tailwind CSS 4 |
| Origem de desenvolvimento | Google AI Studio (informado pela Direção) |
| Verificação realizada | Inspeção estática no GitHub; sem build, execução de testes ou inspeção visual no navegador |
| Regras de autoridade | Marco Zero e Manual Mestre (produto); código vigente (implementação); esta pasta (mapa técnico operacional) |

> **Decisão de trabalho:** o frontend é uma única aplicação com duas experiências complementares. Não criar «versões independentes» do mesmo convite, sessão, conversa ou atividade. **Uma fonte de estado; visões específicas por papel e finalidade.**

---

## 1. Como ler esta arquitetura

### 1.1. Uma documentação em quatro camadas

1. **Produto:** o *porquê* e os limites de cada módulo, definidos nos documentos institucionais.
2. **Experiência:** onde o usuário encontra a funcionalidade, sua hierarquia e comportamento responsivo.
3. **Implementação:** qual componente, função, contexto e regra já realizam o trabalho.
4. **Evidência:** como foi testado e o que permanece não comprovado.

Uma mudança de nome no menu não autoriza criar nova funcionalidade. Uma tela desenhada não prova que a ação está conectada. Uma regra em TypeScript não prova proteção efetiva no servidor.

### 1.2. Vocabulário obrigatório de estado

| Situação | Significado |
|---|---|
| **Localizado** | Arquivo, símbolo ou fluxo identificado no código. Não implica teste. |
| **Preservar** | Componente ou regra existente que deve continuar funcional, salvo decisão explícita. |
| **Divergente** | Duas implementações, regras, destinos ou decisões que entram em conflito. |
| **Decidido / não executado** | A Direção escolheu a solução, mas o código ainda não foi modificado. |
| **Condicionado** | Depende de aprovação de produto, clínica, jurídica, privacidade ou técnica. |
| **Homologado** | Há evidência verificável de execução e aceite; não usar para mera leitura estática. |

### 1.3. O que não é este documento

Não é um projeto novo, nem um pedido para reescrever a aplicação. Não substitui o Marco Zero, o Manual Mestre ou as autorizações de fase. **Os documentos institucionais estão no Google Drive e não são presumidamente acessíveis aos agentes do Google AI Studio.** Os links institucionais, quando citados, servem à rastreabilidade da Direção humana. O agente só deve usar decisões institucionais reproduzidas na missão ou em arquivos de decisão que estejam efetivamente presentes neste repositório. Nunca inferir conteúdo a partir de links inacessíveis.

O código **React/Vite** aqui inspecionado é distinto da base **Next.js** de `PersonApp_v27`; não copiar estruturas entre bases sem avaliação de compatibilidade.

### 1.4. Limite de acesso do agente

Se `docs/google-ai-studio/` não estiver visível no workspace atual, o agente não deve iniciar uma implementação nem tentar localizar cópias no Drive, em outras pastas ou em projetos vizinhos. Deve informar a ausência e aguardar que a Direção disponibilize os arquivos. O mesmo vale para qualquer decisão de produto que não esteja reproduzida no contexto da missão.

Em caso de conflito: o código atual descreve o comportamento existente; esta arquitetura descreve o mapa técnico observado; a missão reproduz a decisão aprovada que delimita a mudança. Se essas fontes forem incompatíveis, parar apenas a parte afetada e pedir esclarecimento.

---

## 2. Arquitetura física encontrada na `main`

```text
personapp_front/
├── package.json                         Tecnologias e scripts
├── vite.config.ts                       Montagem e configuração Vite
├── src/
│   ├── app/
│   │   ├── App.tsx                       Entrada React
│   │   ├── RoleBasedRouter.tsx           Cabeçalho, menu superior e seleção de ambiente
│   │   ├── NavigationContext.tsx         Estado e ações de navegação
│   │   └── PersonappContext.tsx          Dados fictícios, ações e estado compartilhado
│   ├── entities/                         Exportações de tipos do domínio
│   ├── shared/
│   │   ├── ui/                           Componentes visuais reaproveitáveis
│   │   └── api/                          Cache e persistência da demonstração
│   ├── mocks/                            Massas de dados fictícios
│   └── features/
│       ├── auth/                         Entrada/cadastro demonstrativos
│       ├── gamification/                 Experiência pessoal, trilha, atividades, SOS
│       ├── clinical-dashboard/           Experiência profissional e ficha contextual
│       ├── scheduling/                   Busca, vínculo e convites
│       ├── session-engine/               Agenda e sessão simuladas
│       ├── smart-chat/                    Central única e widget de mensagens
│       ├── therapeutic-activities/        Editor e execução de atividades
│       ├── confidential-diary/           Diário pessoal
│       ├── anamnesis/                    Formulários
│       └── financial-accounting/         Gestão e visualizações financeiras
└── packages/
    ├── core/src/                         Tipos, regras e testes unitários
    ├── ui-tokens/src/                    Paleta e tokens existentes
    └── utils/src/                        Utilitários compartilhados
```

**Ponto de entrada:** [`src/app/App.tsx`](../../src/app/App.tsx) monta o `PersonappProvider` e o `RoleBasedRouter`. O contexto de navegação e o contexto de dados sustentam a experiência. A central de mensagens é reutilizada por paciente e profissional, não possui duas fontes independentes de conversas.

### 2.1. Fluxo de composição

```text
App.tsx
  └─ PersonappProvider
      ├─ NavigationProvider                 [NavigationContext.tsx]
      └─ PersonappDataProvider              [PersonappContext.tsx]
          └─ RoleBasedRouter.tsx
              ├─ AuthScreen                 [entrada demonstrativa]
              ├─ PatientWorkspace           [ambiente pessoal]
              ├─ ProfessionalWorkspace      [ambiente profissional]
              ├─ SessionEngineWorkspace     [agenda/sessão contextual]
              └─ SmartChatFloatingWidget    [acesso adicional ao mesmo chat]
```

O `RoleBasedRouter` escolhe o ambiente com base em `activeRole`, `workspace`, `patientTab` e `professionalTab`. **Os menus não são fontes de verdade de negócio:** são maneiras de alcançar os mesmos módulos de domínio.

### 2.2. Estado e persistência

| Responsabilidade | Fonte atual | Observação |
|---|---|---|
| Páginas, contexto de trabalho e estados visuais | `src/app/NavigationContext.tsx` | `workspace`, `patientTab`, `professionalTab`, `sessionViewMode`, `clinicalViewMode`, `financialSubTab` e seleção contextual. |
| Dados compartilhados e ações simuladas | `src/app/PersonappContext.tsx` | Concentra cerca de 3.740 linhas no snapshot, inclusive `links`, `smartChatThreads`, `clinicalSessions`, `patientSessionAccounts`, tarefas e financeiro. Não refatorar em bloco. |
| Tipos e regras de domínio | `packages/core/src/types.ts` e módulos `*Logic.ts` | Reutilizar antes de escrever lógica diretamente na interface. |
| Dados ilustrativos | `src/mocks/*.ts` e `packages/core/src/seedData.ts` | Não apresentar dados fictícios como atendimento real. |
| Cache em memória | `src/shared/api/memoryQueryCache.ts` | Otimização de leitura/consulta de dados derivados. |
| Persistência no navegador | `src/shared/api/queryCache.ts` | `localStorage` com chave `personapp_prototype_state_v3`, escrita atrasada 400 ms. **Não é servidor nem persistência segura.** |

As funções `loginAsRole` e o parâmetro `?autostart=1` participam do acesso demonstrativo. **Não existe autenticação real comprovada no repositório.** A leitura de telas não confirma autorização efetiva, criptografia de ponta a ponta, recebimento bancário ou acesso remoto multiusuário.

---

## 3. Navegação: realidade atual e decisão da Direção

### 3.1. Os destinos codificados hoje

| Ambiente | Arquivo com definição visual | Destinos identificados na `main` (`db32b2cb`) | Estado após NAV-01 (workspace AI Studio, não sincronizado) |
|---|---|---|---|
| Paciente — superior | `src/app/RoleBasedRouter.tsx` | Trilha · Atividades · Sessões · Mensagens · Carteira | **Preservado** sem alteração funcional (desktop `<nav>` e seletor móvel `<select>`). |
| Paciente — inferior móvel | `src/features/gamification/components/PatientWorkspace.tsx` | Trilha · Atividades · Sessões · Mensagens · Carteira | **Preservado** sem alteração. |
| Profissional — **superior** | `src/app/RoleBasedRouter.tsx` | Dashboard · Prontuário · Financeiro · Sessões | **Removido na NAV-01** (`PROFESSIONAL_NAV`, `<nav>` desktop e `<select>` móvel profissional); cabeçalho global (`Personapp` e `Sair`) preservado. |
| Profissional — **lateral** | `src/features/clinical-dashboard/components/ProfessionalWorkspace.tsx` | Dashboard · Prontuário · Financeiro · Mensagens | **Preservado como navegação principal única do profissional**, incluindo recolhimento/expansão, credenciais, badge de não lidas, horizonte temporal e atalhos. |
| Tela contextual de atendimento | `src/features/session-engine/components/SessionEngineWorkspace.tsx` | Agenda e sala/sessão simuladas, alcançadas por `workspace='atendimento'`. | **Preservado com ajuste contextual:** incluído botão `Voltar ao Espaço Profissional` no Nível 1 da Agenda quando `isProfessional` está ativo, preservando a aba profissional de origem. |

**Situação observada:** na `main` (`db32b2cb`) existiam dois menus profissionais distintos. Após a execução da **NAV-01** no workspace do Google AI Studio, o profissional passa a operar com uma única navegação principal (`pro-main-sidebar` com controle `pro-sidebar-collapse-toggle`).

### 3.2. NAV-01 — executada no workspace AI Studio (não sincronizada; homologação pendente)

**Situação atual:** executada no workspace do Google AI Studio com alteração em **dois arquivos de código** (`src/app/RoleBasedRouter.tsx` e `src/features/session-engine/components/SessionEngineWorkspace.tsx`). **O commit `db32b2cb` na `main` não contém a implementação da NAV-01** — a sincronização com o GitHub ainda não foi realizada e a **homologação independente permanece pendente**.

**Mantido:** a navegação lateral recolhível do profissional em `ProfessionalWorkspace.tsx`, o cabeçalho global (`Personapp` e `Sair`), a navegação completa do paciente, a Agenda de Sessões, a central de mensagens, seleções de paciente e os estados/controladores de `NavigationContext.tsx`.  
**Removido:** `PROFESSIONAL_NAV`, desestruturação não utilizada de `professionalTab`, variável `currentNavList` e a exposição da barra superior desktop e do seletor móvel para o papel profissional em `RoleBasedRouter.tsx`.  
**Ajuste contextual incluído:** em `SessionEngineWorkspace.tsx` (Nível 1 — Agenda), adicionado o botão `Voltar ao Espaço Profissional` (`data-testid="back-to-pro-workspace-btn"`) exclusivamente para `isProfessional`, acionando `setWorkspace('profissional')` para preservar a aba profissional de origem.

| Arquivo | Papel efetivo na NAV-01 |
|---|---|
| `src/app/RoleBasedRouter.tsx` | **Editado:** removida a navegação superior profissional (desktop e mobile); preservados cabeçalho global, retorno pela marca `Personapp` via `handleSelectNav`, `Sair` e toda a navegação do paciente. |
| `src/features/clinical-dashboard/components/ProfessionalWorkspace.tsx` | **Inspecionado e preservado sem edição:** `pro-main-sidebar`, `pro-sidebar-collapse-toggle`, recolhimento manual/automático, credenciais, contador de não lidas, cartão de horizonte temporal e atalhos (`Prescrever Atividade` e `Agenda de Sessões`). |
| `src/app/NavigationContext.tsx` | **Inspecionado e preservado sem edição:** `professionalTab`, `setProfessionalTab`, `setWorkspace`, `setSessionViewMode`, `openSessionRoom` e `openPatientDetail`. |
| `src/features/session-engine/components/SessionEngineWorkspace.tsx` | **Editado pontualmente:** mantida entrada na agenda e sala de atendimento; incluído retorno contextual `Voltar ao Espaço Profissional` preservando a aba profissional de origem. |
| `src/features/smart-chat/components/MessagesHubView.tsx` | **Inspecionado e preservado sem edição:** Central de Mensagens acessível pela sidebar profissional e pela navegação do paciente. |
| `src/features/gamification/components/PatientWorkspace.tsx` | **Inspecionado e preservado sem edição:** navegação pessoal e barra inferior móvel intactas. |

**Evidências registradas na execução local (workspace AI Studio — não equivalem a homologação independente):**
- `npm run lint` (`tsc --noEmit`): 0 erros.
- `npm run build` (build Vite): concluído sem erros.
- Testes unitários (`npx tsx --test packages/core/src/*.test.ts src/features/clinical-dashboard/utils/*.test.ts src/features/financial-accounting/utils/*.test.ts`): 64/64 aprovados.
- Verificação em navegador (`playwright-cli`, sem erros de console): confirmados `header nav = 0` e `header select = 0` no perfil profissional em todas as larguras, foco e alternância por teclado (`Enter`) em `pro-sidebar-collapse-toggle`, navegação nas 4 abas laterais, ida à Agenda -> Sala -> `Voltar para Agenda` -> `Voltar ao Espaço Profissional` (preservando `Mensagens`) e retorno via marca `Personapp` (`Dashboard`); navegação do paciente preservada; `overflowPx = 0` nas larguras `320`, `390`, `768`, `1024` e `1440` px para ambos os papéis; capturas desktop (`1440×900`) e mobile (`390×844`) inspecionadas.

### 3.3. NAV-02 — taxonomia do ambiente pessoal ainda a reconciliar

No código, `Trilha` e `Atividades` são destinos separados; `Privacidade` e `Profissionais` são subestados contextuais. Na evolução discutida, a navegação conceitual é **Início, Minha Jornada, Agenda, Mensagens e Conexões**, com Conta pelo avatar.

**Não há autorização para converter tudo por troca de rótulos.** Primeiro mapear: destino antigo → componente existente → nova posição → estados a preservar → retorno mobile. O diário é acionado por `openPatientDiary()` no `NavigationContext`, que direciona para `atividades` e subaba `diario`: um exemplo concreto de dependência que seria quebrada por renomeação cega.

### 3.4. Regra de navegação única

- Um domínio pode ser acessado de vários locais como **atalho**, mas tem uma responsabilidade canônica e um único estado compartilhado.
- O menu principal não define permissão nem comprova vínculo.
- Nenhuma alteração de navegação pode fazer desaparecer funcionalidades já acessíveis ou produzir destinos sem conteúdo.
- As áreas internas de um módulo não precisam necessariamente de um novo item principal.

---

## 4. Jornadas transversais: paciente ↔ profissional

O Personapp não deve ser dividido em dois produtos independentes. A simetria necessária é de **acontecimento e estado**, e não de nomenclatura de tela. Um diário privado não exige cópia no ambiente do profissional; uma mensagem compartilhada exige visão coerente para os participantes autorizados.

| Jornada | Paciente: início/retorno | Profissional: início/retorno | Estado ou ação a localizar | Limite obrigatório |
|---|---|---|---|---|
| Descoberta e contato | `ProfessionalDiscoveryView`; solicita profissional | Contatos e convites no contexto profissional autorizado | `requestProfessionalLink`, tipos `ProfessionalLink`, lógica de `ethicalDiscoveryInviteLogic.ts` | Contato ≠ aceite ≠ vínculo clínico. |
| Vínculos e permissões | `PatientPrivacyPanel` | `ClinicalRecordView` e views pertinentes | `links`, `togglePrivacyPermission`, `revokeProfessionalLink` | Revogação deve restringir acesso; não compartilhar diário por padrão. |
| Agenda e sessão | Atalho Sessões / `SessionEngineWorkspace` | Atalho Agenda de Sessões / mesmo motor | `clinicalSessions`, `bookSelfScheduledSession`, `rescheduleClinicalSession`, `sessionEngineLogic.ts` | Proposta ≠ confirmação; fim de horário ≠ atendimento realizado. |
| Mensagens | `MessagesHubView role="paciente"` | `MessagesHubView role="profissional"` | `smartChatThreads`, lógica em `smartChatLogic.ts` | Dois acessos, uma conversa; chat clínico M-12 permanece condicionado. |
| Atividades | `PatientActivitiesPanel`, `PatientGamificationView` | `ActivityBuilderModal` contextualizado por paciente | `assignNewTask`, `completeInteractiveActivity`, tarefas do estado | Progresso de uso não equivale a melhora clínica. |
| Diário | `ConfidentialDiaryView` | Acesso somente a notas especificamente autorizadas | `openPatientDiary`, lógica de partilha, consentimentos | Privado por padrão, sem exposição do diário inteiro. |
| Financeiro | `PatientHealthWalletView` quando habilitada | `ProfessionalFinancialSuite` | `financialAccountingLogic.ts`, registros do contexto | Registro manual ≠ pagamento conciliado; separar recibos fiscais de declarações. |

### 4.1. Contrato mínimo de um acontecimento compartilhado

Para qualquer funcionalidade A ↔ B, o agente precisa identificar:

1. **Objeto canônico:** por exemplo, uma conversa ou um convite, não dois objetos concorrentes.
2. **Participantes e autoridade:** quem cria, quem pode visualizar, quem pode mudar estado, em quais condições.
3. **Estados:** pendente, aceito, recusado, cancelado, concluído, contestado etc., somente os realmente aplicáveis ao domínio.
4. **Repercussões:** o que muda em cada ambiente, tela, contador e notificação.
5. **Falha e revogação:** erro, recusa, indisponibilidade, perda de permissão, volta ao fluxo.
6. **Evidência:** como a simulação demonstrou o ciclo completo com identidades fictícias.

**Uma mudança não está integrada apenas porque duas interfaces usam a mesma cor, componente ou texto.** Ela precisa respeitar o mesmo acontecimento, com estados e permissões corretos.

---

## 5. Proteção do que já está maduro

| Recurso localizado | Decisão de continuidade |
|---|---|
| Sidebar expansível/compactável do profissional | **Preservar**; é a referência para futura navegação profissional. |
| `MessagesHubView` | **Reutilizar** para os dois papéis; não criar um segundo chat para a navegação. |
| `SmartChatFloatingWidget` | Manter como acesso complementar, sem segunda fonte de dados de mensagens. |
| `SessionEngineWorkspace` e `SessionAgendaCalendarView` | Reutilizar; mover pontos de entrada não autoriza duplicar motor de agenda. |
| `ActivityBuilderModal` e componentes de atividades pessoais | Preservar vínculos existentes antes de reorganizar Minha Jornada. |
| `NavigationContext` | Preservar estados e ações; evitar duas fontes de seleção de tela. |
| `packages/core/src` | Reusar regras e tipos. Não recriar regras de negócio dentro de JSX. |
| `src/mocks` | Preservar dados demonstrativos sem confundi-los com dados verdadeiros. |

**Maturidade aqui significa responsabilidade localizada e potencial de reaproveitamento.** Ela não significa homologação técnica ou clínica. A retenção do componente depende de comportamento comprovado ao testar.

---

## 6. Registro de divergências e decisões

| ID | Evidência na `main` | Estado | Resolução/controlador |
|---|---|---|---|
| **NAV-01** | Menu superior profissional em `RoleBasedRouter.tsx` + sidebar em `ProfessionalWorkspace.tsx` (na `main` `db32b2cb`) | **Executada no workspace AI Studio (não sincronizada; homologação pendente)** | Navegação superior profissional removida em `RoleBasedRouter.tsx`; sidebar preservada em `ProfessionalWorkspace.tsx`; retorno contextual adicionado em `SessionEngineWorkspace.tsx`; `NavigationContext.tsx` preservado. Aguardando sincronização com GitHub e homologação independente. |
| **NAV-02** | Trilha/Atividades/Sessões/Mensagens/Carteira vs. arquitetura pessoal em discussão | **Reconciliar** | Fazer mapa de destinos/consumidores antes de alterar a taxonomia. |
| **DS-01** | `src/index.css` usa DM Sans/Plus Jakarta Sans; `packages/ui-tokens/src/index.ts` contém paleta divergente da identidade digital B anteriormente aprovada | **Reconciliar** | Avaliar Design System efetivamente vigente, impacto nos componentes e referência aprovada. Não recolorir em massa por suposição. |
| **TRUST-01** | `useAuthForm.ts` tinha `privacyAccepted = true`; textos afirmavam criptografia/proteção E2E não demonstrada (na `main` `db32b2cb`) | **Executada no workspace AI Studio (não sincronizada; homologação pendente)** | Em `useAuthForm.ts`, `privacyAccepted` alterado para `false` por padrão; em `AuthScreen.tsx`, removidas promessas de E2E e adicionados aviso explícito de protótipo F0 (`localStorage`), modal legível de Termos de Uso e Política de Privacidade (LGPD), fluxo simulado de recuperação de senha, alternância de visibilidade de senha, confirmação de senha e acessibilidade de formulário; regras cobertas em `personappLogic.ts` e `personappLogic.test.ts`. [PR #1](https://github.com/tag08-com-br/personapp_front/pull/1) permanece externo/não mesclado; aguardando sincronização e homologação independente. |
| **STATE-01** | `PersonappContext.tsx` concentra muitas ações e estados (~3.740 linhas) | **Risco estrutural** | Só modularizar mediante diagnóstico, dependências mapeadas e testes. Evitar reescrita geral. |
| **TEST-01** | Arquivos `*.test.ts`; `package.json` sem script `test`; `lint` apenas `tsc --noEmit` | **Evidência insuficiente** | Em missão própria, definir execução reproduzível e cobertura sem afirmar testes já executados. |
| **SEC-01** | `localStorage`, acesso simulado por papel e `?autostart=1` | **F0 demonstrativa** | Sem dados clínicos reais. Arquitetura e validações específicas antes da F1. |
| **SCOPE-01** | Interfaces de chat clínico, diário, atendimento e fiscal aparecem no protótipo | **Escopo condicionado** | Não interpretar interface desenhada como aprovação automática de M-12, M-15, M-16 ou M-17. |
| **PRO-01** | Dashboard profissional (`ProfessionalDashboardView.tsx` e `ProductivityMetricsStrip.tsx`) exibia promessa não comprovada de criptografia, rótulos divergentes das fórmulas reais (`Taxa de Ocupação`, `7 dias`, `Horas Trabalhadas no Mês`), duplicação visual de alerta entre Radar CRM e Atualizações recentes e ausência de identificação do paciente nos Padrões de interação | **Executada no workspace AI Studio (não sincronizada; homologação pendente)** | Recompostos exclusivamente `ProfessionalDashboardView.tsx` e `ProductivityMetricsStrip.tsx`: selo explícito de ambiente demonstrativo (F0), remoção da afirmação de criptografia, alinhamento semântico dos 4 KPIs, Radar CRM e Produtividade às fórmulas existentes, deduplicação visual de alertas com o Radar, identificação explícita do paciente de referência (`Ana Clara`) em Padrões de interação e equilíbrio espacial desktop/mobile preservando `DailyAgendaCard.tsx`, `BilateralInviteCard.tsx`, `erpCrmCockpitLogic.ts`, `ProfessionalWorkspace.tsx` e NAV-01. Aguardando revisão, sincronização e homologação independente. |

### 6.1. O que fazer quando um agente encontrar outra divergência

Registrar em `ARCHITECTURE.md`: ID novo, arquivos, fato observável, comportamento afetado, risco para outros domínios, decisão existente e condição de resolução. **Não implementar solução adicional apenas porque ela parece mais elegante.** Se houver conflito de decisão de produto, levar à Direção antes de alterar o código.

---

## 7. Orientações visuais e de experiência

- **Fonte visual do produto:** confrontar com o Manual Mestre e Design System vigente. A versão histórica da identidade digital B referia Inter e acentos turquesa, lavanda, coral e amarelo; a implementação atual diverge. A decisão de conciliação visual deve ser explícita, sem trocar tokens em massa antecipadamente.
- **Primeiro arquitetura de seção, depois componente:** a navegação não deve resultar em duas estruturas competindo pela mesma função.
- **Responsividade:** avaliar pelo menos 320, 390, 768, 1024 e 1440 px e comportamento de recolhimento, retorno, foco e scroll.
- **Acessibilidade:** ordem de tabulação, foco visível, alvos interativos, mensagens de erro, zoom e movimento reduzido; as verificações precisam ser executadas.
- **Linguagem:** quando uma tela for mera demonstração, não exibir promessa de criptografia, segurança clínica, pagamento bancário ou confirmação automática não implementados.

---

## 8. Portas de qualidade antes de qualquer integração de missão

| Etapa | Evidência exigida |
|---|---|
| 1. Diagnóstico | Caminho exato, símbolo existente, componente consumidor, reprodução da divergência. |
| 2. Reaproveitamento | Justificativa do componente preservado e do que será alterado; alternativa descartada. |
| 3. Contrato de escopo | Lista de arquivos editados, criados e explicitamente proibidos de mudar. |
| 4. Jornadas | Verificação de entrada, atualização de estado e repercussão nos dois ambientes, quando aplicável. |
| 5. Qualidade técnica | Execução real de `npm run lint`, `npm run build` e testes disponíveis; registrar comando e resultado. Não inventar comando `test` inexistente. |
| 6. Visual e acessibilidade | Evidência de navegadores/telas equivalentes, estados vazios, mobile, foco e ausência de duplicação. |
| 7. Continuidade | Atualização desta arquitetura e do catálogo apenas onde o código mudou, com commit e decisão. |
| 8. Sincronização | O Google AI Studio continua a fonte de edição; não mesclar branches do GitHub sem reconciliação e autorização. |

**Se não foi executado, registrar “não verificado”.** Compilação aprovada não substitui teste de comportamento; teste em dados fictícios não comprova operação segura.

---

## 9. Como manter este documento vivo sem retrabalho

Cada missão aprovada deve atualizar **só o trecho afetado**, preservando o histórico de decisões. Para todo componente adicionado ou modificado, atualizar no [catálogo](COMPONENT_CATALOG.md) o local, a responsabilidade, seus consumidores e os impactos. Para toda mudança de jornada, revisar a seção 4; para toda alteração de navegação, revisar a seção 3; para decisões abertas, revisar a seção 6.

**Regra anti-alucinação:** nenhum agente pode criar um novo `Workspace`, `Context`, menu, serviço, modelo de convite, central de mensagens ou motor de sessão sem demonstrar por que o responsável existente não pode ser estendido com segurança. O documento não bloqueia uma solução nova justificada; bloqueia a duplicação sem investigação.

### Histórico de referência

| Versão | Data | Commit-base | Natureza | Status |
|---|---|---|---|---|
| 0.2 | 10/12/2026 | `db32b2cb` | Reestruturação documental, sem alterações de aplicação | **Proposta local para revisão** |
| 0.3 (DOC-01 / registro NAV-01) | 10/12/2026 | `db32b2cb` (referência pré-NAV-01 na `main`) + workspace AI Studio local (não sincronizado) | Incorporação oficial em `docs/google-ai-studio/` e registro pontual da NAV-01 (`RoleBasedRouter.tsx`, `SessionEngineWorkspace.tsx`; preservação de `ProfessionalWorkspace.tsx` e `NavigationContext.tsx`) | **Executada no workspace; não sincronizada com GitHub; homologação independente pendente** |
| 0.3 (registro TRUST-01 / AuthScreen) | 10/12/2026 | `db32b2cb` (referência pré-alterações na `main`) + workspace AI Studio local (não sincronizado) | Adequação da tela de entrada/cadastro (`AuthScreen.tsx`, `useAuthForm.ts`, `authService.ts`, `personappLogic.ts`, `personappLogic.test.ts`): opt-in LGPD explícito (`privacyAccepted = false`), transparência F0 sem promessas E2E, acesso social demonstrativo (Google/Apple), cadastro progressivo em 3 etapas com barra de progresso, modal de Termos/Privacidade, recuperação simulada de senha e responsividade 320–1440 px | **Executada no workspace; não sincronizada com GitHub; homologação independente pendente** |
| 0.3 (registro PRO-01 / Dashboard Profissional) | 10/12/2026 | `db32b2cb` (referência pré-alterações na `main`) + workspace AI Studio local (não sincronizado) | Recomposição visual e semântica do Dashboard profissional existente (`ProfessionalDashboardView.tsx` e `ProductivityMetricsStrip.tsx`), sem criar módulos paralelos nem alterar fórmulas/dados (`erpCrmCockpitLogic.ts`, `DailyAgendaCard.tsx`, `BilateralInviteCard.tsx` e NAV-01 preservados intactos); verificada com `npm run lint`, `npm run build`, 18/18 testes unitários pertinentes e inspeção em navegador (`320–1440 px`, `overflowPx = 0`) | **Executada no workspace; não sincronizada com GitHub; homologação independente pendente** |

**Validação pendente:** sincronização do workspace com o GitHub pela Direção, homologação independente da NAV-01, dos ajustes de `TRUST-01` e da PRO-01 no marco correspondente, levantamento exaustivo dos demais consumidores e comparação com decisões documentais mais recentes. Não usar a fotografia de `db32b2cb` como contendo NAV-01, `AuthScreen` ou PRO-01.
