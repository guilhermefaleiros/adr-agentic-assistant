# Especificação Técnica — Assistente Agêntico para Criação de ADRs

## Resumo Executivo

O sistema é implementado como uma camada de sessão sobre o Mastra framework, expondo rotas REST customizadas (`/api/adr/*`) via Hono. O estado de cada sessão é mantido em um `Map<sessionId, SessionState>` em memória; o histórico de mensagens do agente entrevistador reutiliza o sistema de threads nativo do Mastra (threadId = sessionId). Após o encerramento da entrevista, um Mastra Workflow determinístico orquestra o agente escritor e o agente revisor (com até 2 ciclos de revisão), retornando o ADR aprovado de forma síncrona na mesma resposta HTTP.

## Arquitetura do Sistema

### Visão Geral dos Componentes

| Componente                | Arquivo                                           | Responsabilidade                                                                |
| ------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------- |
| **SessionStore**          | `src/mastra/session/session-store.ts`             | `Map<sessionId, SessionState>` em memória; CRUD de sessões                      |
| **InterviewerAgent**      | `src/mastra/agents/interviewer-agent.ts`          | Gera perguntas de clarificação usando thread Mastra; retorna JSON estruturado   |
| **WriterAgent**           | `src/mastra/agents/writer-agent.ts`               | Gera o ADR no formato expandido a partir do contexto acumulado                  |
| **ReviewerAgent**         | `src/mastra/agents/reviewer-agent.ts`             | Valida qualidade e completude do ADR; retorna aprovação ou feedback estruturado |
| **AdrGenerationWorkflow** | `src/mastra/workflows/adr-generation-workflow.ts` | Orquestra Writer → Reviewer com branch de revisão (máx. 2 ciclos)               |
| **AdrRoutes**             | `src/mastra/api/adr-routes.ts`                    | Hono router com os 3 endpoints `/api/adr/*`                                     |
| **Types**                 | `src/mastra/types/session.ts`                     | Interfaces TypeScript para SessionState, requests e responses                   |
| **index.ts** (modificado) | `src/mastra/index.ts`                             | Registra agentes, workflow e server routes no Mastra                            |

**Fluxo de dados:**

```
POST /api/adr/sessions
  → SessionStore.create() → InterviewerAgent.generate(threadId) → resposta com 1ª pergunta

POST /api/adr/sessions/:id/answer
  → SessionStore.get() → InterviewerAgent.generate(threadId, resposta)
      → [se isComplete=false] → retorna próxima pergunta
      → [se isComplete=true]  → AdrGenerationWorkflow.execute(context)
                                   writerStep → reviewerStep → [branch revisão] → ADR aprovado
                               → SessionStore.update(status=completed, adr) → retorna ADR
```

## Design de Implementação

### Interfaces Principais

```typescript
// src/mastra/types/session.ts
export type SessionPhase =
  | "interviewing"
  | "generating"
  | "reviewing"
  | "completed"
  | "error";

export interface SessionState {
  id: string;
  threadId: string; // igual ao id — usado pelo InterviewerAgent
  phase: SessionPhase;
  questionCount: number;
  maxQuestions: number; // fixo: 7
  accumulatedContext: string; // contexto inicial + respostas formatadas
  adr?: string; // preenchido ao final
  createdAt: Date;
}

export interface InterviewerOutput {
  question?: string;
  isComplete: boolean;
  contextSummary?: string; // preenchido quando isComplete=true
}

export interface ReviewerOutput {
  approved: boolean;
  feedback?: string; // lista de seções a corrigir, se reprovado
}
```

### Modelos de Dados

**SessionState** (descrito acima) — única entidade de domínio, mantida no `Map`.

**Contexto acumulado**: string pt-BR construída incrementalmente no formato:

```
Contexto inicial: <texto>
Pergunta 1: <pergunta> | Resposta: <resposta>
Pergunta 2: <pergunta> | Resposta: <resposta>
...
```

### Endpoints de API

#### `POST /api/adr/sessions`

Inicia sessão com contexto inicial.

Request:

```json
{ "initialContext": "string" }
```

Response `201`:

```json
{
  "sessionId": "uuid-v4",
  "status": "interviewing",
  "question": "string",
  "questionNumber": 1,
  "estimatedTotal": 6
}
```

#### `POST /api/adr/sessions/:id/answer`

Envia resposta; pode retornar próxima pergunta ou ADR final (síncrono).

Request:

```json
{ "answer": "string" }
```

Response — entrevista em curso `200`:

```json
{
  "sessionId": "string",
  "status": "interviewing",
  "question": "string",
  "questionNumber": 3,
  "estimatedTotal": 6
}
```

Response — ADR gerado `200`:

```json
{
  "sessionId": "string",
  "status": "completed",
  "adr": "# Título ADR\n..."
}
```

#### `GET /api/adr/sessions/:id`

Consulta estado atual da sessão (útil para debug).

Response `200`:

```json
{
  "sessionId": "string",
  "status": "interviewing | generating | reviewing | completed | error",
  "questionNumber": 3,
  "estimatedTotal": 6
}
```

**Erros**: todos retornam `{ "error": "mensagem em pt-BR" }` com código HTTP adequado (400, 404, 500).

### Design dos Agentes

**InterviewerAgent** — usa `tool_choice: required` com ferramenta `complete-interview` (parâmetro `contextSummary`). Quando o agente invoca a ferramenta, `isComplete=true`. O system prompt define:

- Máximo 7 perguntas; encerrar antecipadamente se contexto for suficiente.
- Cobrir: problema/contexto, alternativas, critérios de decisão, consequências.
- Responder sempre em pt-BR.

**WriterAgent** — recebe `accumulatedContext` como mensagem de usuário. System prompt instrui a gerar ADR completo (7 seções), status="Proposto", Markdown válido, sem inventar informações.

**ReviewerAgent** — recebe `adrContent` como mensagem. Usa ferramenta `review-result` com campos `approved: boolean` e `feedback: string`. Verifica: 7 seções presentes, ≥2 alternativas, consequências positivas e negativas.

### Design do Workflow (AdrGenerationWorkflow)

```
Inputs: { accumulatedContext: string }
Outputs: { adr: string }

Step 1 — writerStep:   WriterAgent.generate(accumulatedContext) → adrDraft
Step 2 — reviewerStep: ReviewerAgent.generate(adrDraft)         → { approved, feedback }

Branch:
  approved=true  → retorna adrDraft
  approved=false & revisionCycle < 2 → writerRevisionStep(adrDraft + feedback) → reviewerStep
  approved=false & revisionCycle == 2 → retorna adrDraft (melhor esforço)
```

O `revisionCycle` é passado como variável de contexto do workflow entre os steps.

## Pontos de Integração

- **OpenAI API** (`openai/gpt-4o`): todos os agentes usam o mesmo modelo. Credencial via variável de ambiente `OPENAI_API_KEY` (já presente em `.env`).
- **Mastra thread storage**: o InterviewerAgent usa threadId para persistir histórico na memória do processo. Nenhuma configuração adicional necessária com o storage padrão em memória do Mastra.

## Abordagem de Testes

### Testes Unidade

- **SessionStore**: criar, ler, atualizar sessões; testar expiração de sessão inválida.
- **InterviewerOutput parser**: garantir que a saída da ferramenta `complete-interview` é corretamente interpretada.
- **ReviewerOutput parser**: garantir que `approved` e `feedback` são extraídos corretamente da ferramenta.
- **Deve utilizar o framework VITEST para uso dos testes**

### Testes de E2E

Não aplicável — sem frontend. Testes de integração via HTTP cobrem o E2E do sistema.

## Sequenciamento de Desenvolvimento

### Ordem de Construção

1. **Types + SessionStore** — base sem dependências externas; permite testar lógica de sessão isolada.
2. **InterviewerAgent** — agente mais complexo (usa thread + ferramenta de conclusão); validar prompt e tool use antes de avançar.
3. **WriterAgent + ReviewerAgent** — mais simples (input/output direto); desenvolver juntos.
4. **AdrGenerationWorkflow** — depende de Writer e Reviewer; testar o branch de revisão.
5. **AdrRoutes + registro no index.ts** — monta tudo; testar integração end-to-end.
6. **Testes** — cobrir cenários críticos com os agentes mockados.

### Dependências Técnicas

- `OPENAI_API_KEY` válida em `.env`.
- Verificar suporte a rotas customizadas Hono na versão `@mastra/core@1.17.0` (API `server.routes` ou `serverMiddleware`). Se indisponível, usar um Hono app separado ou Express middleware injetado via `server.middleware`.
- Nenhuma dependência de pacote adicional prevista (Zod e `@mastra/core` já disponíveis).

## Monitoramento e Observabilidade

- **Logs de sessão**: `INFO` ao criar sessão (sessionId, phase); `INFO` ao encerrar entrevista (número de perguntas); `WARN` ao ADR ser reprovado pelo revisor (ciclo N). Sem log de payload (contexto arquitetural sensível).
- **Erros**: `ERROR` com mensagem descritiva, sem stack trace em produção.
- Sem infraestrutura de métricas nesta release (fora de escopo). Console.log via `mastra.logger` é suficiente.

## Considerações Técnicas

### Decisões Principais

| Decisão                   | Escolha                          | Justificativa                                                                                                |
| ------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Orquestração multi-agente | Mastra Workflow                  | Fluxo determinístico e testável; passos com tipos explícitos; suporte nativo a branch para ciclos de revisão |
| Resposta da API           | Síncrona                         | Simplifica o consumidor; geração + revisão ocorre em segundos; sem necessidade de polling ou websockets      |
| Persistência de sessão    | Map em memória + threadId Mastra | Alinhado com restrição do PRD (sem banco de dados); threadId nativo mantém histórico sem código extra        |
| Exposição de API          | Rotas customizadas `/api/adr/*`  | Contrato REST explícito e controlado; desacopla do formato padrão `api/agents/{id}/generate`                 |

### Riscos Conhecidos

- **API de server routes no Mastra v1.17**: a forma exata de registrar rotas Hono customizadas pode variar. Mitigação: consultar documentação da versão exata via `mastra` skill antes de implementar; fallback para middleware Hono injetado.
- **Latência síncrona**: pipeline writer+reviewer pode levar 10–20s. Mitigação: timeout de cliente configurável; informar no contrato da API.
- **Limite de tokens no InterviewerAgent**: contexto acumulado cresce a cada resposta. Mitigação: resumir respostas longas ao adicionar ao `accumulatedContext` (sem repassar o histórico bruto para o writer).

### Conformidade com Skills Padrões

- **`mastra`** (`.agents/skills/mastra/`) — obrigatória para verificar a API exata de `createWorkflow`, `createStep`, e registro de rotas customizadas na versão instalada.
- **`agent-development`** (`.agents/skills/agent-development/`) — referência para system prompt design e uso de ferramentas nos três agentes.

### Arquivos relevantes e dependentes

- `src/mastra/index.ts` — modificado para registrar novos agentes, workflow e rotas
- `src/mastra/agents/weather-agent.ts` — referência de padrão (não modificado)
- `src/mastra/tools/weather-tool.ts` — referência de padrão de ferramenta (não modificado)
- `package.json` — verificar se dependências extras são necessárias após análise da skill `mastra`
- `.env` — `OPENAI_API_KEY` deve estar presente
