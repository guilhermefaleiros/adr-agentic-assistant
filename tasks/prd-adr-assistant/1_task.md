# Tarefa 1.0: Tipos e SessionStore

<critical>Ler os arquivos de prd.md e techspec.md desta pasta, se você não ler esses arquivos sua tarefa será invalidada</critical>

## Visão Geral

Criar as interfaces TypeScript que definem o contrato de dados do sistema e implementar o `SessionStore`, módulo responsável por gerenciar o ciclo de vida das sessões em memória. Esta é a fundação de todas as demais tarefas — nenhum agente ou rota pode ser construído sem este módulo.

<skills>
### Conformidade com Skills Padrões

- **`mastra`** (`.agents/skills/mastra/`) — consultar para verificar compatibilidade de tipos com `@mastra/core`
</skills>

<requirements>
- Criar `src/mastra/types/session.ts` com todas as interfaces e tipos definidos na techspec
- Criar `src/mastra/session/session-store.ts` com Map em memória
- `SessionStore` deve expor: `create(initialContext)`, `get(id)`, `update(id, patch)`, `delete(id)`
- IDs de sessão devem ser UUID v4
- Nenhuma dependência externa além das já presentes no projeto (`zod`, `@mastra/core`, `crypto`)
</requirements>

## Subtarefas

- [ ] 1.1 Criar `src/mastra/types/session.ts` com `SessionPhase`, `SessionState`, `InterviewerOutput`, `ReviewerOutput`
- [ ] 1.2 Criar `src/mastra/session/session-store.ts` com Map e métodos CRUD
- [ ] 1.3 Escrever testes unitários do SessionStore
- [ ] 1.4 Executar `npx tsc --noEmit` e garantir zero erros

## Detalhes de Implementação

Ver seção **Interfaces Principais** e **Modelos de Dados** da `techspec.md`.

## Critérios de Sucesso

- `SessionPhase` cobre os 5 estados: `interviewing`, `generating`, `reviewing`, `completed`, `error`
- `SessionStore.create()` retorna um `SessionState` com `id` UUID, `phase: "interviewing"`, `questionCount: 0`, `maxQuestions: 7`
- `SessionStore.get()` retorna `undefined` para IDs inexistentes (sem lançar exceção)
- `SessionStore.update()` aplica patch parcial sem sobrescrever campos não informados
- TypeScript compila sem erros

## Testes da Tarefa

- [ ] Testes de unidade: `create`, `get`, `update`, `delete` com IDs válidos e inválidos
- [ ] Teste: `get` com ID inexistente retorna `undefined`
- [ ] Teste: `update` com patch parcial preserva campos não alterados
- [ ] Teste: IDs gerados são strings no formato UUID v4

<critical>SEMPRE CRIE E EXECUTE OS TESTES DA TAREFA ANTES DE CONSIDERÁ-LA FINALIZADA</critical>

## Arquivos relevantes

- `src/mastra/types/session.ts` — novo
- `src/mastra/session/session-store.ts` — novo
- `tasks/prd-adr-assistant/techspec.md` — seções "Interfaces Principais" e "Modelos de Dados"
