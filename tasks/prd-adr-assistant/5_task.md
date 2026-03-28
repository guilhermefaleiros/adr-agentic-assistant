# Tarefa 5.0: Workflow de Geração de ADR

<critical>Ler os arquivos de prd.md e techspec.md desta pasta, se você não ler esses arquivos sua tarefa será invalidada</critical>

## Visão Geral

Implementar o `AdrGenerationWorkflow`, que orquestra os agentes Escritor e Revisor de forma determinística. O workflow recebe o contexto acumulado da entrevista, gera o ADR, valida com o revisor e — se necessário — solicita reescrita de seções específicas (máximo 2 ciclos de revisão).

<skills>
### Conformidade com Skills Padrões

- **`mastra`** (`.agents/skills/mastra/`) — **obrigatória**: verificar API exata de `createWorkflow`, `createStep`, `.branch()` e passagem de variáveis de contexto entre steps na versão instalada (`@mastra/core@1.17.0`)
</skills>

<requirements>
- Criar `src/mastra/workflows/adr-generation-workflow.ts`
- Input do workflow: `{ accumulatedContext: string }`
- Output do workflow: `{ adr: string }`
- Steps: `writerStep` → `reviewerStep` → branch de revisão
- Branch: se `approved=false` e `revisionCycle < 2`, executar `writerRevisionStep` com ADR + feedback, depois `reviewerStep` novamente
- Se `approved=false` após 2 ciclos, retornar o último `adrDraft` (melhor esforço) — RF-17
- `revisionCycle` deve ser passado como variável de contexto entre steps
- Registrar o workflow no `src/mastra/index.ts`
</requirements>

## Subtarefas

- [ ] 5.1 Consultar a skill `mastra` para confirmar a API de `createWorkflow` e `.branch()` na versão instalada
- [ ] 5.2 Criar `adr-generation-workflow.ts` com `writerStep`, `reviewerStep` e branch de revisão
- [ ] 5.3 Implementar controle de `revisionCycle` como variável de contexto do workflow
- [ ] 5.4 Registrar workflow no `index.ts`
- [ ] 5.5 Escrever testes com agentes mockados
- [ ] 5.6 Executar `npx tsc --noEmit` e garantir zero erros

## Detalhes de Implementação

Ver seção **Design do Workflow (AdrGenerationWorkflow)** da `techspec.md`.

Lógica do branch:
```
writerStep → reviewerStep
  approved=true                        → retorna adrDraft
  approved=false & revisionCycle < 2  → writerRevisionStep(adrDraft + feedback) → reviewerStep
  approved=false & revisionCycle == 2 → retorna adrDraft (melhor esforço)
```

## Critérios de Sucesso

- Contexto completo → ADR aprovado na 1ª revisão → workflow retorna ADR
- ADR reprovado uma vez → escritor recebe feedback → revisor aprova na 2ª tentativa → workflow retorna ADR
- ADR reprovado 2 vezes → workflow retorna último rascunho sem erro de execução
- TypeScript compila sem erros

## Testes da Tarefa

- [ ] Teste unitário: `revisionCycle` incrementa corretamente entre ciclos
- [ ] Teste de integração: fluxo "aprovado na 1ª revisão" — WriterAgent e ReviewerAgent mockados
- [ ] Teste de integração: fluxo "aprovado na 2ª revisão" — ReviewerAgent mock retorna `approved=false` na 1ª chamada
- [ ] Teste de integração: fluxo "2 reprovações" — workflow termina sem exceção e retorna string não vazia

<critical>SEMPRE CRIE E EXECUTE OS TESTES DA TAREFA ANTES DE CONSIDERÁ-LA FINALIZADA</critical>

## Arquivos relevantes

- `src/mastra/workflows/adr-generation-workflow.ts` — novo
- `src/mastra/index.ts` — modificar para registrar o workflow
- `src/mastra/agents/writer-agent.ts` — depende da Tarefa 3.0
- `src/mastra/agents/reviewer-agent.ts` — depende da Tarefa 4.0
- `src/mastra/types/session.ts` — depende da Tarefa 1.0
