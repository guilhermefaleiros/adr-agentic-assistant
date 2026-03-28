# PRD — Assistente Agêntico para Criação de ADRs

## Visão Geral

Desenvolvedores júnior e pleno frequentemente têm dificuldade em produzir Architecture Decision Records (ADRs) completos e bem estruturados. Falta experiência para identificar quais alternativas documentar, quais consequências considerar e como articular o contexto de forma clara para leitores futuros.

Este produto é um sistema multi-agent acessível via API que conduz uma **entrevista iterativa** com o desenvolvedor, coletando contexto sobre a decisão arquitetural através de perguntas guiadas. Ao final, gera um ADR em Markdown no formato expandido (Título, Status, Contexto, Decisão, Alternativas Consideradas, Consequências e Notas).

O sistema utiliza três agentes com papéis distintos: **Entrevistador** (coleta contexto), **Escritor** (redige o ADR) e **Revisor** (valida qualidade e completude).

Toda a interação acontece em **português (pt-BR)**.

## Objetivos

- **Completude**: 100% dos ADRs gerados devem conter todas as 7 seções do formato expandido preenchidas de forma coerente.
- **Eficiência**: A entrevista deve ser concluída em no máximo 5 a 7 perguntas de clarificação, evitando fadiga do desenvolvedor.
- **Qualidade**: O agente revisor deve identificar e sinalizar lacunas antes da entrega final, garantindo que o ADR não contenha seções vagas ou genéricas.
- **Adoção**: Reduzir a barreira de entrada para criação de ADRs, tornando o processo guiado e acessível para desenvolvedores com pouca experiência em documentação arquitetural.

## Histórias de Usuário

**Persona primária**: Desenvolvedor júnior ou pleno que precisa documentar uma decisão arquitetural no projeto.

- Como **desenvolvedor júnior**, eu quero iniciar uma sessão de criação de ADR enviando um contexto inicial para que o sistema me guie com as perguntas certas, sem eu precisar saber a estrutura de um ADR.
- Como **desenvolvedor pleno**, eu quero responder perguntas objetivas sobre minha decisão arquitetural para que ao final eu receba um ADR completo e bem escrito, economizando tempo de redação.
- Como **desenvolvedor**, eu quero receber o ADR final em Markdown diretamente na resposta da API para que eu possa copiar e incluir no repositório do projeto sem etapas adicionais.
- Como **desenvolvedor**, eu quero que o sistema me faça no máximo 7 perguntas para que o processo seja rápido e não interrompa significativamente meu fluxo de trabalho.
- Como **desenvolvedor**, eu quero que o ADR gerado seja revisado automaticamente antes de me ser entregue para que eu tenha confiança na qualidade do documento.

## Funcionalidades Principais

### F1 — Gerenciamento de Sessão

Criação e controle do ciclo de vida de uma sessão de entrevista para geração de ADR.

**Por que é importante**: A sessão é o mecanismo que permite a interação iterativa entre o desenvolvedor e o sistema. Sem ela, não há como manter o estado da conversa entre as chamadas de API.

**Como funciona**: O desenvolvedor inicia uma sessão enviando um contexto inicial (descrição da decisão arquitetural). O sistema cria a sessão e retorna a primeira pergunta. Cada resposta do dev alimenta a próxima pergunta até que o entrevistador tenha contexto suficiente ou atinja o limite de perguntas.

**Requisitos funcionais**:
1. RF-01: O sistema deve permitir criar uma nova sessão recebendo um contexto inicial em texto livre.
2. RF-02: O sistema deve manter o estado da sessão em memória durante o ciclo de vida da interação (sem persistência de longo prazo).
3. RF-03: O sistema deve permitir que o desenvolvedor envie respostas às perguntas do entrevistador de forma incremental (uma por vez).
4. RF-04: O sistema deve encerrar a sessão e entregar o ADR final quando o processo de entrevista, escrita e revisão estiver completo.

### F2 — Entrevista Inteligente (Agente Entrevistador)

Coleta estruturada de contexto através de perguntas de clarificação adaptativas.

**Por que é importante**: Desenvolvedores menos experientes não sabem quais informações são relevantes para um ADR. O entrevistador guia a coleta de forma que o escritor tenha insumo suficiente para gerar um documento completo.

**Como funciona**: O agente entrevistador analisa o contexto fornecido, identifica lacunas em relação às seções do ADR expandido e formula perguntas direcionadas. Cada resposta do dev é incorporada ao contexto acumulado.

**Requisitos funcionais**:
5. RF-05: O entrevistador deve analisar o contexto inicial e gerar a primeira pergunta de clarificação.
6. RF-06: O entrevistador deve formular no máximo 5 a 7 perguntas ao longo da sessão.
7. RF-07: As perguntas devem cobrir os eixos necessários para preencher as seções do ADR: contexto do problema, alternativas consideradas, critérios de decisão e consequências esperadas.
8. RF-08: O entrevistador deve ser capaz de encerrar a fase de perguntas antecipadamente se o contexto já for suficiente (antes de atingir o limite de 5-7 perguntas).
9. RF-09: Cada pergunta deve ser clara, objetiva e em português (pt-BR).

### F3 — Geração do ADR (Agente Escritor)

Redação do documento ADR a partir do contexto coletado na entrevista.

**Por que é importante**: Transformar respostas informais e contexto bruto em um documento técnico estruturado exige habilidade de redação que o agente escritor fornece de forma consistente.

**Como funciona**: Após a fase de entrevista, o agente escritor recebe todo o contexto acumulado e gera o ADR no formato expandido em Markdown.

**Requisitos funcionais**:
10. RF-10: O escritor deve gerar o ADR no formato expandido contendo: Título, Status, Contexto, Decisão, Alternativas Consideradas, Consequências e Notas.
11. RF-11: O campo Status do ADR gerado deve ser "Proposto" por padrão.
12. RF-12: O ADR deve ser gerado em Markdown válido e em português (pt-BR).
13. RF-13: O escritor deve utilizar exclusivamente o contexto coletado na entrevista, sem inventar informações não fornecidas pelo desenvolvedor.

### F4 — Revisão e Validação (Agente Revisor)

Verificação de qualidade e completude do ADR gerado antes da entrega.

**Por que é importante**: Garante que o documento entregue atende a um padrão mínimo de qualidade, evitando seções vagas, incompletas ou inconsistentes.

**Como funciona**: O agente revisor recebe o ADR gerado pelo escritor, avalia cada seção contra critérios de qualidade e, se necessário, solicita ao escritor que reescreva seções específicas antes da entrega final.

**Requisitos funcionais**:
14. RF-14: O revisor deve validar que todas as 7 seções do formato expandido estão presentes e preenchidas.
15. RF-15: O revisor deve verificar que a seção "Alternativas Consideradas" contém ao menos 2 alternativas.
16. RF-16: O revisor deve verificar que a seção "Consequências" aborda impactos positivos e negativos.
17. RF-17: Se o revisor identificar problemas, deve solicitar ao escritor uma nova versão das seções afetadas (máximo 2 ciclos de revisão).
18. RF-18: O revisor deve retornar o ADR aprovado para entrega ao desenvolvedor.

## Experiência do Usuário

### Jornada via API

A interação é inteiramente via endpoints REST. O fluxo típico:

1. **Início**: O desenvolvedor faz um `POST` enviando o contexto inicial da decisão arquitetural. Recebe de volta a primeira pergunta do entrevistador.
2. **Entrevista**: O desenvolvedor responde cada pergunta com um `POST` contendo sua resposta. Recebe a próxima pergunta ou a indicação de que a entrevista foi concluída.
3. **Geração e Revisão**: Após a última pergunta, o sistema automaticamente aciona o escritor e o revisor. O desenvolvedor aguarda (ou faz polling) até o ADR estar pronto.
4. **Entrega**: O ADR final em Markdown é retornado no body da resposta da API.

### Considerações de UX da API

- As respostas da API devem indicar claramente o estado da sessão (entrevistando, gerando, revisando, concluído).
- Cada resposta durante a entrevista deve conter o número da pergunta atual e o total estimado (ex: "Pergunta 2 de 6").
- Mensagens de erro devem ser descritivas e em português.

## Restrições Técnicas de Alto Nível

- **Provider de IA**: OpenAI (modelo GPT-4o).
- **Framework**: Mastra + TypeScript como stack obrigatória.
- **Protocolo**: API REST exposta pelo dev server do Mastra.
- **Persistência**: Apenas em memória durante a sessão — sem banco de dados ou storage.
- **Idioma**: Todas as interações e o ADR gerado devem estar em português (pt-BR).
- **Dados sensíveis**: O contexto da sessão pode conter informações arquiteturais internas. Não deve haver logging de payloads em produção.

## Fora de Escopo

- **Frontend/UI**: Nenhuma interface gráfica nesta release. Apenas API.
- **Persistência de longo prazo**: Sessões existem apenas em memória; não há banco de dados.
- **Autenticação e autorização**: A API não terá camada de auth nesta versão.
- **Histórico de sessões**: Não é possível recuperar sessões anteriores ou ADRs já gerados.
- **Templates customizáveis de ADR**: O formato expandido é fixo; o desenvolvedor não pode alterar as seções.
- **Suporte multi-idioma**: Apenas pt-BR. Suporte a outros idiomas é consideração futura.
- **Integração com repositórios Git**: O ADR não será commitado automaticamente; o dev recebe o Markdown e faz o commit manualmente.
