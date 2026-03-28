# Tarefa 4.0: Agente Revisor

<critical>Ler os arquivos de prd.md e techspec.md desta pasta, se você não ler esses arquivos sua tarefa será invalidada</critical>

## Visão Geral

Implementar o `ReviewerAgent`, responsável por validar a qualidade e completude do ADR gerado pelo escritor. O agente avalia o documento contra critérios objetivos e retorna um veredito estruturado (`approved` + `feedback`) via ferramenta `review-result`.

<skills>
### Conformidade com Skills Padrões

- **`mastra`** (`.agents/skills/mastra/`) — verificar API de `Agent` e `createTool`
- **`agent-development`** (`.agents/skills/agent-development/`) — referência para design de ferramentas com saída estruturada
</skills>

<requirements>
- Criar `src/mastra/agents/reviewer-agent.ts`
- Criar `src/mastra/tools/review-result-tool.ts` com ferramenta `review-result`
- A ferramenta `review-result` deve ter campos: `approved: boolean` e `feedback: string`
- O agente deve verificar obrigatoriamente (RF-14 a RF-16):
  - Todas as 7 seções estão presentes e preenchidas
  - A seção "Alternativas Consideradas" contém ao menos 2 alternativas
  - A seção "Consequências" aborda impactos positivos e negativos
- Quando `approved=false`, `feedback` deve listar especificamente quais seções precisam de revisão e por quê
- Registrar o agente no `src/mastra/index.ts`
</requirements>

## Subtarefas

- [ ] 4.1 Criar ferramenta `review-result-tool.ts` com schema Zod
- [ ] 4.2 Criar `reviewer-agent.ts` com system prompt que define os critérios de validação
- [ ] 4.3 Garantir que o system prompt instrui a retornar `feedback` específico e acionável quando `approved=false`
- [ ] 4.4 Registrar agente no `index.ts`
- [ ] 4.5 Escrever testes com mock do modelo OpenAI
- [ ] 4.6 Executar `npx tsc --noEmit` e garantir zero erros

## Detalhes de Implementação

Ver seção **Design dos Agentes — ReviewerAgent** e **F4 — Revisão e Validação** da `techspec.md` e `prd.md`.

## Critérios de Sucesso

- ADR completo e válido → `approved=true`
- ADR sem a seção "Alternativas Consideradas" → `approved=false` com `feedback` mencionando a seção
- ADR com "Consequências" apenas positivas → `approved=false` com `feedback` específico
- ADR com menos de 2 alternativas → `approved=false` com `feedback` específico
- TypeScript compila sem erros

## Testes da Tarefa

- [ ] Teste unitário: parser de `ReviewerOutput` com saída de ferramenta mockada
- [ ] Teste de integração: ADR válido → `approved=true`
- [ ] Teste de integração: ADR com seção ausente → `approved=false` + feedback descritivo
- [ ] Teste de integração: ADR com apenas 1 alternativa → `approved=false`
- [ ] Teste de integração: ADR com consequências apenas positivas → `approved=false`

<critical>SEMPRE CRIE E EXECUTE OS TESTES DA TAREFA ANTES DE CONSIDERÁ-LA FINALIZADA</critical>

## Arquivos relevantes

- `src/mastra/agents/reviewer-agent.ts` — novo
- `src/mastra/tools/review-result-tool.ts` — novo
- `src/mastra/index.ts` — modificar para registrar o agente
- `src/mastra/types/session.ts` — depende da Tarefa 1.0
- `src/mastra/agents/weather-agent.ts` — referência de padrão
