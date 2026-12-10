# Protocolo de missões para os agentes do Google AI Studio

**Versão 0.5 · 10/12/2026 · Personapp · Frontend · Missões, contexto,
marcos e melhoria contínua**

## 1. Contrato de execução e limites de acesso

O ambiente de edição é o **Google AI Studio Build Mode**. O workspace
atual é a referência de edição; o GitHub `main` representa somente o
último estado enviado. Antes de escrever, conferir o workspace e os
arquivos reais.

### 1.1. Acesso às fontes

1.  Não presumir acesso ao Google Drive, Manual Mestre, Marco Zero ou
    conversas anteriores.
2.  Não procurar documentos alternativos em outros projetos, pastas ou
    repositórios, salvo autorização explícita.
3.  Decisões institucionais necessárias devem ser reproduzidas na missão
    com identificador, nome, trecho aprovado e restrições.
4.  `docs/google-ai-studio/` só é consultável se estiver fisicamente
    presente e legível no workspace atual.
5.  Se faltar documento, decisão ou arquivo necessário, interromper
    somente a parte afetada. Não reconstruir por inferência.
6.  Se código, documentação e decisão divergirem, registrar a diferença.
    O código descreve o que existe; a decisão aprovada define o que se
    pretende alterar.

### 1.2. Regras não negociáveis

-   Não criar sem localizar componente, função, estado, serviço, tipo e
    consumidores existentes.
-   Não duplicar responsabilidade nem criar estados paralelos sem
    justificativa.
-   Preservar funcionalidades maduras; evoluir por mudanças pontuais.
-   Considerar os ambientes pessoal e profissional em toda
    funcionalidade compartilhada.
-   F0 usa dados fictícios. Não declarar backend, criptografia,
    segurança, integração ou conformidade não comprovados.
-   Não inventar testes ou homologação.
-   Atualizar arquitetura e catálogo quando suas responsabilidades
    mudarem.
-   Não sobrescrever trabalho do AI Studio com snapshot antigo do
    GitHub.
-   Um único responsável pela escrita em cada conjunto de arquivos por
    vez.

## 2. Google AI Studio: usar corretamente, sem extrapolar

### 2.1. Build Mode

A documentação oficial descreve o Build Mode como uma experiência
baseada em componentes do Antigravity Agent, com contexto de prompts
anteriores e estado dos arquivos, gestão de múltiplos arquivos e
verificação de alterações.

Aplicação prática: - Sempre que possível, continuar no mesmo projeto e
conversa do Build Mode durante um ciclo. - Não pedir reanálise integral
do projeto nem repetição de relatórios se o estado dos arquivos não
mudou. - Mesmo com contexto anterior, conferir os arquivos e símbolos
diretamente envolvidos antes de editar. - Em conversa nova, fornecer
resumo curto do marco, estado do workspace, documentos locais e
missão. - Code tab e preview ajudam a conferir código e comportamento. -
Annotation Mode pode indicar uma região visual específica, mas não
substitui referência ao componente, caminho e critério funcional.

### 2.2. Managed Agents API é diferente do Build Mode

Managed Agents Quickstart descreve a Gemini Interactions API. Nela,
contexto da conversa e estado do ambiente são dimensões separadas. A
compactação automática em torno de 135 mil tokens e os dados de uso nos
eventos `step.stop` pertencem a esse fluxo da API.

**Não transportar esses números, limites, controles ou métricas para o
Build Mode sem confirmação específica.** Registrar tokens/créditos do
Build Mode somente quando a interface fornecer medição confiável.

### 2.3. Skills, MCP e recursos full-stack

As Skills pré-instaladas no AI Studio Build descritas pelo Google são
voltadas principalmente à Gemini API. Não instalá-las automaticamente
para tarefas comuns de React, TypeScript ou CSS.

O Build Mode oferece Node.js, pacotes npm, Firebase e recursos
full-stack. Isso não autoriza introduzir backend, autenticação,
Firebase, banco de dados ou dependências no Personapp sem missão e
decisão próprias.

### 2.4. Sincronização GitHub

O Google documenta sincronização bidirecional pelo painel GitHub em
Settings. Isso não significa que toda mudança externa apareça
automaticamente no workspace.

-   Conferir o estado de sincronização antes de enviar ou receber
    alterações.
-   Não usar commit antigo para restaurar arquivos que evoluíram no AI
    Studio.
-   A Direção decide quando fazer push.
-   Push cria candidato a marco; não é homologação.
-   Após push, auditar o diff entre SHAs e conferir as missões
    autorizadas.

## 3. Fluxo enxuto de uma missão

  -----------------------------------------------------------------------
  Passo                   Ação                    Evidência mínima
  ----------------------- ----------------------- -----------------------
  A. Base                 Confirmar workspace,    Estado e divergências.
                          último SHA sincronizado 
                          e documentos locais.    

  B. Localização          Ler arquivos-alvo e     Caminhos, símbolos e
                          dependências diretas.   consumidores.

  C. Reutilização         Identificar o que       Mapa curto de
                          preservar, ajustar,     reaproveitamento.
                          reposicionar ou         
                          remover.                

  D. Execução             Alterar somente o       Diff real.
                          escopo autorizado.      

  E. Verificação          Testar mudanças e       Comandos, resultados e
                          dependências afetadas.  evidências.

  F. Memória              Atualizar documentos    Registro pontual.
                          efetivamente afetados.  
  -----------------------------------------------------------------------

Não transformar a localização em auditoria geral. Não produzir plano
extenso que repita a missão. Um resumo pré-edição curto é suficiente:
arquivos, componentes a preservar, mudanças previstas e bloqueios. Se as
premissas estiverem confirmadas, executar o escopo autorizado sem pedir
aprovação a cada subetapa.

## 4. Modelo obrigatório de missão

``` markdown
# PERSONAPP · GOOGLE AI STUDIO · MISSÃO [ID] — [objetivo]

## 0. Base e autoridade
- Ambiente: workspace atual do Google AI Studio Build Mode.
- Último commit sincronizado conhecido: [SHA]; não presumir equivalência.
- Documentos locais: [arquivos e seções pertinentes].
- Decisão institucional: [ID + nome + trecho aprovado reproduzido aqui].
- Escopo autorizado e exclusões.

## 1. Divergência comprovada
- Comportamento atual e evidência.
- Resultado esperado.
- Arquivos, símbolos e consumidores.
- Fatos confirmados e hipóteses.

## 2. Reaproveitamento
- PRESERVAR:
- AJUSTAR:
- REPOSICIONAR:
- REMOVER (somente se duplicado/obsoleto comprovado):
- NÃO CRIAR:
- Dependências e consumidores.

## 3. Arquivos
- EDITAR:
- INSPECIONAR, SEM ALTERAR:
- PROTEGIDOS:
- Novos arquivos: somente com justificativa.

## 4. Resultado e aceite
- Comportamento e fluxos afetados.
- Visual e responsividade.
- Testes técnicos e funcionais.
- Regressões proibidas e evidências.

## 5. Entrega
- Mudanças reais por arquivo.
- Componentes preservados/reutilizados.
- Testes, limitações e pendências.
- Atualizações documentais.
- Estado GitHub; sem push/merge sem autorização.
```

## 5. Registro compacto de continuidade

``` text
Missão / ciclo:
Workspace e SHA-base conhecido:
Arquivos previstos x alterados:
O que foi preservado:
O que foi ajustado/removido e por quê:
Consumidores e papéis afetados:
Testes e evidências reais:
Pendências:
Documentação atualizada:
Estado de sincronização:
```

## 6. Ciclos e marcos

  -----------------------------------------------------------------------
  Unidade                 Finalidade              Encerramento
  ----------------------- ----------------------- -----------------------
  Missão                  Resolver divergência    Implementada e
                          delimitada.             verificada, ou
                                                  bloqueada com causa.

  Ciclo                   Agrupar missões         Conjunto coerente e
                          relacionadas.           pronto para
                                                  sincronização.

  Marco                   Auditar código          Após diff e aceite da
                          sincronizado.           Direção.
  -----------------------------------------------------------------------

Não há obrigação de push por missão. Antecipar marco para alterações em
navegação global, estado central, permissões ou módulos compartilhados
de alto impacto.

Procedimento: 1. Agente lista mudanças e verificações. 2. Direção
sincroniza pelo painel GitHub do AI Studio. 3. Confirmar novo SHA. 4.
Comparar com o marco anterior, sem reauditar tudo por padrão. 5.
Conferir arquivos autorizados, dependências, duplicações, regressões e
documentação. 6. Classificar: aceito, aceito com ressalvas ou não
aceito.

## 7. Economia de contexto e prevenção de retrabalho

O objetivo é reduzir o **custo por resultado aceito**, não apenas
encurtar prompts.

### 7.1. Contexto em camadas

1.  Essencial no prompt: objetivo, base, arquivos, símbolos, limites e
    aceite.
2.  Documentação direcionada: somente seções pertinentes de Arquitetura,
    Catálogo e Protocolo.
3.  Expansão sob necessidade: consumidores, tipos, funções e testes
    diretamente relacionados.

Não pedir leitura integral de todos os arquivos por rotina. Não repetir
contexto que continua válido na conversa atual do Build Mode. Se o
estado puder ter mudado, verificar o arquivo específico.

### 7.2. Reutilização antes de criação

Antes de criar componente, hook, estado, contexto ou arquivo,
demonstrar: - o que já existe e onde; - qual diferença funcional
permanece; - por que adaptar o existente não resolve; - qual
responsabilidade nova justifica a criação; - quais consumidores serão
afetados.

### 7.3. Escopo e escrita

-   Um agente/editor responsável pela escrita em cada conjunto de
    arquivos.
-   Não imprimir arquivos inteiros nem repetir grandes trechos no
    relatório sem necessidade.
-   Não criar dependências, ferramentas ou serviços sem justificativa.
-   Não executar auditoria geral para defeito localizado.
-   Não refatorar arquivos grandes por conveniência.
-   Não alterar dados, fórmulas ou regras de domínio quando a missão
    pede apresentação.

### 7.4. Validação proporcional

-   Executar build e verificação de tipos quando houver mudança de
    código.
-   Rodar testes existentes que cobrem a lógica alterada e consumidores
    diretos.
-   Ampliar testes se a alteração afetar estado global, navegação,
    permissões ou vários módulos.
-   Não criar infraestrutura de testes nova em missão de apresentação.
-   Relatar o que não foi testado.

### 7.5. Comandos conhecidos

Na última `main` examinada: - `npm run lint` executava `tsc --noEmit`
(tipos, não ESLint). - `npm run build` executava `vite build`. - Não
havia script `npm test`; `tsx` estava disponível para testes
`node:test`.

Conferir o `package.json` atual antes de executar ou declarar comandos.

### 7.6. Diagnóstico de falha

Reproduzir, separar causa de hipótese, corrigir uma causa por vez e
repetir testes pertinentes. Se persistir, interromper tentativas
especulativas e registrar o menor bloqueio necessário.

## 8. Checagem e evolução do método

  -----------------------------------------------------------------------
  Momento                 Conferir                Resposta ao desvio
  ----------------------- ----------------------- -----------------------
  Antes da edição         Arquivos, símbolos,     Corrigir premissa antes
                          reutilização, limites e de implementar.
                          resultado.              

  Ao encerrar             Escopo, qualidade,      Correção pontual.
                          testes, visual e        
                          regressões.             

  No marco                Diff, documentação e    Não homologar até
                          comportamento.          corrigir.
  -----------------------------------------------------------------------

Registrar por missão: resultado na primeira execução, arquivos previstos
x alterados, reutilização, regressões, causa do desvio e tokens/créditos
somente quando exibidos. Não inferir consumo pelo tamanho da resposta.

Revisar o protocolo no fechamento de um marco ou diante de falha crítica
recorrente. Não alterar todo o método por erro isolado.

## 9. Estado do ciclo

NAV-01 e DOC-01 foram reportadas como concluídas no workspace do Google
AI Studio, mas ainda dependem de sincronização e auditoria independente
no GitHub. A próxima missão profissional é
`docs/google-ai-studio/missions/PRO-01.md`.

Antes de executá-la, confirmar os quatro documentos locais,
NAV-01/DOC-01 no workspace e o `package.json` atual. Não restaurar
arquivos a partir da `main` antiga `db32b2c`.

## 10. Referências oficiais do Google

Consultadas em 10/12/2026: -
https://aistudio.google.com/docs/aistudio-build-mode -
https://aistudio.google.com/docs/managed-agents-quickstart -
https://aistudio.google.com/docs/coding-agents.md

A primeira descreve Build Mode, contexto de projeto, gestão
multi-arquivo, verificação, preview, Annotation Mode e sincronização
GitHub. A segunda descreve Managed Agents pela Interactions API. A
terceira descreve Skills, documentação legível por máquina e regras de
projeto; as Skills citadas são voltadas principalmente à Gemini API.
