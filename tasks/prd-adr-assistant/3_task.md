# Tarefa 3.0: Agente Escritor

<critical>Ler os arquivos de prd.md e techspec.md desta pasta, se você não ler esses arquivos sua tarefa será invalidada</critical>

## Visão Geral

Implementar o `WriterAgent`, responsável por transformar o contexto acumulado da entrevista em um ADR completo no formato expandido. O agente deve gerar Markdown válido em pt-BR, cobrindo obrigatoriamente as 7 seções, sem inventar informações não fornecidas pelo desenvolvedor.

<skills>
### Conformidade com Skills Padrões

- **`mastra`** (`.agents/skills/mastra/`) — verificar API de `Agent` e passagem de contexto como mensagem
- **`agent-development`** (`.agents/skills/agent-development/`) — referência para design de system prompt
</skills>

<requirements>
- Criar `src/mastra/agents/writer-agent.ts`
- O agente recebe `accumulatedContext` como mensagem do usuário e retorna o ADR em Markdown
- O ADR deve conter obrigatoriamente as 7 seções: Título, Status, Contexto, Decisão, Alternativas Consideradas, Consequências, Notas (RF-10)
- O campo Status deve ser sempre "Proposto" (RF-11)
- O ADR deve ser gerado em pt-BR com Markdown válido (RF-12)
- O agente não deve inventar informações ausentes no contexto (RF-13) — se informação faltar, indicar "Não informado" na seção
- Registrar o agente no `src/mastra/index.ts`
</requirements>

## Subtarefas

- [ ] 3.1 Criar `writer-agent.ts` com system prompt que define o formato expandido do ADR
- [ ] 3.2 Garantir que o system prompt proíbe explicitamente a invenção de informações
- [ ] 3.3 Registrar agente no `index.ts`
- [ ] 3.4 Escrever testes com mock do modelo OpenAI
- [ ] 3.5 Executar `npx tsc --noEmit` e garantir zero erros

## Detalhes de Implementação

Ver seção **Design dos Agentes — WriterAgent** e **F3 — Geração do ADR** da `techspec.md` e `prd.md`.

Formato expandido esperado:
```markdown
# [Título]

**Status**: Proposto

## Contexto
## Decisão
## Alternativas Consideradas
## Consequências
## Notas
```

## Critérios de Sucesso

- Dado um `accumulatedContext` de teste, o agente retorna Markdown com as 7 seções presentes
- O campo Status contém exatamente "Proposto"
- O texto gerado está em pt-BR
- Para campos sem informação no contexto, a seção existe com "Não informado" em vez de conteúdo inventado
- TypeScript compila sem erros

## Testes da Tarefa

- [ ] Teste unitário: verificar que o output contém as 7 seções obrigatórias (regex/parse no Markdown)
- [ ] Teste unitário: Status é sempre "Proposto" independente do contexto
- [ ] Teste de integração: contexto de teste completo → ADR com todas seções preenchidas
- [ ] Teste de integração: contexto incompleto (sem alternativas) → seção com "Não informado"

<critical>SEMPRE CRIE E EXECUTE OS TESTES DA TAREFA ANTES DE CONSIDERÁ-LA FINALIZADA</critical>

## Arquivos relevantes

- `src/mastra/agents/writer-agent.ts` — novo
- `src/mastra/index.ts` — modificar para registrar o agente
- `src/mastra/types/session.ts` — depende da Tarefa 1.0
- `src/mastra/agents/weather-agent.ts` — referência de padrão
