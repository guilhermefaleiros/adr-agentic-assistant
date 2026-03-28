# Tarefa 6.0: Rotas REST e Integração Final

<critical>Ler os arquivos de prd.md e techspec.md desta pasta, se você não ler esses arquivos sua tarefa será invalidada</critical>

## Visão Geral

Implementar as rotas REST customizadas `/api/adr/*` via Hono e registrá-las no servidor Mastra. Esta tarefa integra todos os módulos anteriores em um sistema funcional, expondo a API completa que permite criar sessões, enviar respostas e receber o ADR final de forma síncrona.

<skills>
### Conformidade com Skills Padrões

- **`mastra`** (`.agents/skills/mastra/`) — **obrigatória**: verificar como registrar rotas Hono customizadas no `Mastra` server na versão `@mastra/core@1.17.0` (API `server.routes`, `serverMiddleware` ou equivalente)
</skills>

<requirements>
- Criar `src/mastra/api/adr-routes.ts` com Hono router
- Implementar os 3 endpoints conforme contrato da techspec:
  - `POST /api/adr/sessions` — cria sessão, retorna primeira pergunta (HTTP 201)
  - `POST /api/adr/sessions/:id/answer` — envia resposta; retorna próxima pergunta OU ADR final (HTTP 200, síncrono)
  - `GET /api/adr/sessions/:id` — consulta estado da sessão (HTTP 200)
- Respostas de erro com `{ "error": "mensagem em pt-BR" }` (HTTP 400, 404, 500)
- Atualizar `src/mastra/index.ts` para registrar agentes, workflow e rotas
- Logs de sessão: `INFO` ao criar (sessionId, phase), `INFO` ao encerrar entrevista, `WARN` ao ADR ser reprovado — sem log de payload
- O endpoint `POST /sessions/:id/answer` deve:
  1. Chamar o `InterviewerAgent` com a resposta do usuário
  2. Se `isComplete=false`: retornar próxima pergunta com `questionNumber` e `estimatedTotal`
  3. Se `isComplete=true`: executar `AdrGenerationWorkflow` sincronamente e retornar ADR
</requirements>

## Subtarefas

- [ ] 6.1 Consultar a skill `mastra` para confirmar a API de registro de rotas customizadas
- [ ] 6.2 Criar `adr-routes.ts` com os 3 endpoints
- [ ] 6.3 Implementar lógica de orquestração em `POST /sessions/:id/answer` (entrevista → workflow)
- [ ] 6.4 Adicionar tratamento de erros com mensagens em pt-BR para todos os endpoints
- [ ] 6.5 Atualizar `index.ts` para registrar tudo (agentes, workflow, rotas)
- [ ] 6.6 Escrever testes de integração dos endpoints
- [ ] 6.7 Testar manualmente via `npm run dev` + chamadas HTTP
- [ ] 6.8 Executar `npx tsc --noEmit` e garantir zero erros

## Detalhes de Implementação

Ver seção **Endpoints de API**, **Design dos Agentes** e **Monitoramento e Observabilidade** da `techspec.md`.

Contratos de request/response completos estão documentados na `techspec.md`.

## Critérios de Sucesso

- `POST /api/adr/sessions` com `{ "initialContext": "..." }` retorna HTTP 201 com `sessionId`, `status: "interviewing"` e primeira `question`
- `POST /api/adr/sessions/:id/answer` retorna próxima pergunta enquanto entrevista está em curso
- Após última pergunta, o mesmo endpoint retorna HTTP 200 com `status: "completed"` e o ADR em Markdown
- `GET /api/adr/sessions/:id` retorna estado atual da sessão
- Sessão inexistente retorna HTTP 404 com `{ "error": "Sessão não encontrada" }`
- Body inválido retorna HTTP 400 com mensagem descritiva em pt-BR
- `npx tsc --noEmit` passa sem erros
- `npm run dev` inicia o servidor sem erros

## Testes da Tarefa

- [ ] Teste de integração: `POST /sessions` → 201 com `sessionId` e `question`
- [ ] Teste de integração: `POST /sessions/:id/answer` em sequência até `isComplete=true` → 200 com `adr`
- [ ] Teste de integração: `GET /sessions/:id` retorna estado correto em cada fase
- [ ] Teste: `POST /sessions/:id/answer` com ID inexistente → 404
- [ ] Teste: `POST /sessions` sem `initialContext` → 400
- [ ] Teste: `POST /sessions/:id/answer` sem `answer` → 400

<critical>SEMPRE CRIE E EXECUTE OS TESTES DA TAREFA ANTES DE CONSIDERÁ-LA FINALIZADA</critical>

## Arquivos relevantes

- `src/mastra/api/adr-routes.ts` — novo
- `src/mastra/index.ts` — modificar para registrar rotas, agentes e workflow
- `src/mastra/session/session-store.ts` — depende da Tarefa 1.0
- `src/mastra/agents/interviewer-agent.ts` — depende da Tarefa 2.0
- `src/mastra/workflows/adr-generation-workflow.ts` — depende da Tarefa 5.0
- `src/mastra/types/session.ts` — depende da Tarefa 1.0
