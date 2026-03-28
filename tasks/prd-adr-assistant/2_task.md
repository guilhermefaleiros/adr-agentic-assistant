# Tarefa 2.0: Agente Entrevistador

<critical>Ler os arquivos de prd.md e techspec.md desta pasta, se você não ler esses arquivos sua tarefa será invalidada</critical>

## Visão Geral

Implementar o `InterviewerAgent`, responsável por conduzir a entrevista com o desenvolvedor. O agente analisa o contexto acumulado, identifica lacunas em relação às seções do ADR e formula perguntas direcionadas em pt-BR. Quando o contexto for suficiente (ou após 7 perguntas), invoca a ferramenta `complete-interview` para sinalizar o encerramento.

<skills>
### Conformidade com Skills Padrões

- **`mastra`** (`.agents/skills/mastra/`) — verificar API de `Agent`, `createTool`, uso de threads e `tool_choice`
- **`agent-development`** (`.agents/skills/agent-development/`) — referência para design de system prompt e ferramentas
</skills>

<requirements>
- Criar `src/mastra/agents/interviewer-agent.ts`
- Criar `src/mastra/tools/complete-interview-tool.ts` com ferramenta `complete-interview`
- O agente deve usar o sistema de threads do Mastra (threadId = sessionId) para manter histórico
- Máximo 7 perguntas; encerrar antecipadamente se contexto já for suficiente (RF-08)
- Todas as perguntas em português pt-BR (RF-09)
- A ferramenta `complete-interview` deve receber `contextSummary: string` (resumo estruturado do contexto coletado)
- A resposta do agente deve ser parseável para `InterviewerOutput` ({ question?, isComplete, contextSummary? })
- Registrar o agente no `src/mastra/index.ts`
</requirements>

## Subtarefas

- [ ] 2.1 Criar ferramenta `complete-interview-tool.ts` com schema Zod
- [ ] 2.2 Criar `interviewer-agent.ts` com system prompt cobrindo os eixos do ADR: problema/contexto, alternativas, critérios de decisão, consequências
- [ ] 2.3 Integrar agente com sistema de threads do Mastra
- [ ] 2.4 Registrar agente no `index.ts`
- [ ] 2.5 Escrever testes com mock do modelo OpenAI
- [ ] 2.6 Executar `npx tsc --noEmit` e garantir zero erros

## Detalhes de Implementação

Ver seção **Design dos Agentes — InterviewerAgent** da `techspec.md`.

Os eixos que o system prompt deve cobrir (RF-07):
- Contexto do problema e motivação da decisão
- Alternativas consideradas e por que foram descartadas
- Critérios de decisão utilizados
- Consequências esperadas (positivas e negativas)

## Critérios de Sucesso

- Dado um contexto inicial, o agente retorna a primeira pergunta relevante em pt-BR
- Após 7 perguntas ou contexto suficiente, o agente invoca `complete-interview` com `contextSummary` preenchido
- `isComplete=true` somente quando a ferramenta é invocada
- O histórico de mensagens é mantido entre chamadas usando o mesmo `threadId`
- TypeScript compila sem erros

## Testes da Tarefa

- [ ] Teste unitário: parser de `InterviewerOutput` com saída de ferramenta mockada
- [ ] Teste unitário: agente retorna `isComplete=false` nas primeiras perguntas
- [ ] Teste de integração: sequência de 3 chamadas com threadId compartilhado preserva histórico
- [ ] Teste de integração: após 7 chamadas, `isComplete=true` é retornado

<critical>SEMPRE CRIE E EXECUTE OS TESTES DA TAREFA ANTES DE CONSIDERÁ-LA FINALIZADA</critical>

## Arquivos relevantes

- `src/mastra/agents/interviewer-agent.ts` — novo
- `src/mastra/tools/complete-interview-tool.ts` — novo
- `src/mastra/index.ts` — modificar para registrar o agente
- `src/mastra/types/session.ts` — depende da Tarefa 1.0
- `src/mastra/agents/weather-agent.ts` — referência de padrão
