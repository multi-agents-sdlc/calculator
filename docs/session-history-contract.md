# Contrato do registo de cálculo e do histórico da sessão

- **Task:** #73 (subtask "Definir o modelo do registo de cálculo e o ponto de captura na sessão")
- **Estado:** proposto (aguarda revisão do dono do produto nas questões em aberto)
- **Âmbito:** contrato de dados e de apresentação. **Não** define código de produção; a
  implementação é uma subtask seguinte.
- **Fonte de verdade do resultado:** a representação textual impressa ao utilizador. O
  histórico nunca reformata nem recalcula valores.

---

## 1. Modelo do registo (`CalculationRecord`)

Um registo representa **um cálculo concluído com sucesso** durante a sessão ativa.

| Campo         | Nome interno | Tipo      | Obrigatório | Formato / regras |
| ------------- | ------------ | --------- | ----------- | ---------------- |
| Posição       | `position`   | inteiro   | sim         | 1-based. Primeiro registo da sessão = `1`. Incrementa exatamente `1` por cada cálculo bem-sucedido. Nunca reutilizada, nunca reordenada, nunca renumerada. |
| Expressão     | `expression` | string    | sim         | Linha submetida pelo utilizador, **como foi lida**, sem o terminador de linha final. Preserva espaços internos e capitalização; não é normalizada, trimada por dentro nem reescrita pelo avaliador. Comprimento ≥ 1 (após remoção do `\n` final). |
| Resultado     | `result`     | string    | sim         | Representação textual do resultado **exatamente como é impressa ao utilizador**, produzida pela mesma função de formatação usada no output normal. É uma string e não um número para garantir que o histórico reproduz o output atual sem alterar casas decimais, notação, arredondamentos ou unidades. |
| Timestamp     | `timestamp`  | string    | não         | ISO-8601 UTC com milissegundos, e.g. `2025-01-31T14:03:07.512Z`. Opcional, apenas para diagnóstico. **Nunca** usado para ordenar nem para apresentar; a ordem é dada por `position`. Pode ser omitido sem qualquer impacto no contrato. |

Notas de tipagem:

- `result` é sempre string, inclusive para resultados numéricos. Se a implementação
  internamente calcular um valor numérico, este é convertido **uma única vez** pela função
  de formatação já existente, e essa mesma string é reutilizada para impressão e para o
  registo (fonte única de formatação — secção 2).
- `expression` é o texto de entrada, não a árvore sintática nem a expressão normalizada.
- Não existem campos de estado (`erro`, `duração`, `id` aleatório). A identidade do registo
  é a sua `position` dentro da sessão.

### 1.1 Estrutura da sessão (`SessionHistory`)

```
SessionHistory = {
  records:      CalculationRecord[]   // append-only, ordem crescente de position
  nextPosition: number                // == records.length + 1
}
```

Invariantes (válidos em qualquer transporte, incluindo testes):

1. `records` é **append-only**: um registo nunca é editado nem removido durante a sessão.
2. `records[i].position === i + 1` para todo o `i` (numeração contígua a partir de 1).
3. `nextPosition === records.length + 1`.
4. O histórico pertence **exclusivamente à sessão ativa**: criado no arranque, destruído no
   fim. Sem ficheiro, sem variáveis de ambiente, sem cache partilhada, sem persistência
   entre execuções (ver AC-7).
5. O histórico **não** faz parte do avaliador: consultar o histórico não pode afetar
   expressões seguintes, o último resultado (`ans`) nem o resultado de qualquer cálculo.

---

## 2. Ponto de captura no fluxo de cálculo

Fluxo atual de uma linha submetida no terminal, com o ponto de captura marcado:

```
1. ler linha do stdin
2. linha vazia?            -> ignorar (comportamento atual, nada é registado)
3. é um comando?           -> tratar comando (secção 3); NÃO é registado como cálculo
4. validar / analisar a expressão
     └─ falha -> imprimir erro (comportamento atual), NÃO registar        [ver Q1]
5. avaliar a expressão
     └─ falha -> imprimir erro (comportamento atual), NÃO registar        [ver Q1]
6. formatar o resultado uma única vez  ->  `resultText`
7. >>>>>> PONTO DE CAPTURA <<<<<<
   append(SessionHistory) de
     { position: nextPosition, expression: <linha lida, sem \n>, result: resultText }
8. imprimir `resultText`  (exatamente como hoje: mesma string, mesmo destino, mesmo formato)
```

Regras do ponto de captura:

- **Depois** da avaliação bem-sucedida e **antes** da impressão do resultado.
- A captura **não altera o output**: `resultText` é a string que já seria impressa; o passo 7
  não pode modificar, reordenar nem duplicar a impressão do passo 8.
- A captura é **observacional**: não muda o valor de `ans` / último resultado, nem o estado
  da sessão além de `records` e `nextPosition`.
- A captura **não pode impedir a impressão do resultado**. Se o append falhar (situação de
  erro de programação), o resultado é impresso na mesma no `stdout`, e a falha é reportada
  no `stderr` com prefixo `[aviso]`. Nada é escrito no `stdout` adicional, para não poluir o
  output que hoje é apresentado.
- O comando de consulta de histórico (`historico`, secção 3) **não** gera registo, porque
  não é um cálculo.

Ordem relativa captura vs. output é testável: para a expressão `2+2`, o `stdout` contém
exatamente o mesmo texto que antes da existência do histórico, e o registo criado tem
`expression = "2+2"` e `result` igual ao texto impresso (sem linha nova).

---

## 3. Formato de apresentação

Limite de apresentação (constante de configuração, não mágica no código):

- `HISTORY_PAGE_LIMIT = 20` — número máximo de registos listados por invocação de
  `historico`. Aplica-se **apenas à apresentação**; todos os registos da sessão permanecem
  em memória e consultáveis por posição.

### 3.1 Listagem — `historico` (alias `history`)

Comandos reconhecidos sem distinção de maiúsculas/minúsculas, e sempre como a linha inteira
(sem argumentos).

Formato de cada linha (uma linha por registo):

```
{position}) {expression} = {result}
```

- Separador literal: `") "` após a posição, `" = "` entre expressão e resultado.
- Sem alinhamento por colunas, sem cores, sem prefixos variáveis — texto simples e estável.
- `expression` e `result` são impressos sem truncagem. Se a expressão contiver caracteres de
  controlo de linha (`\n`, `\r`), são substituídos por um espaço **apenas na apresentação**;
  o registo guarda o valor original.
- Ordem de apresentação: **ordem cronológica crescente de `position`** dentro da janela.
- Janela: se `total > HISTORY_PAGE_LIMIT`, são mostrados os **registos mais recentes** até ao
  limite, ou seja, as posições `total - HISTORY_PAGE_LIMIT + 1 .. total`, ainda apresentadas
  por ordem crescente. Resolve em conjunto o AC-2 (ordem cronológica) e o AC-4 (só os mais
  recentes até ao limite).
- Quando a janela está truncada, é impressa **após** as linhas uma linha de rodapé:

```
A mostrar os últimos {exibidos} de {total} registos.
```

  Quando `total <= HISTORY_PAGE_LIMIT`, o rodapé **não** é impresso.

Exemplo com `HISTORY_PAGE_LIMIT = 3` e 5 registos:

```
3) 10/2 = 5
4) 5+1 = 6
5) 6*2 = 12
A mostrar os últimos 3 de 5 registos.
```

### 3.2 Histórico vazio — `historico` sem registos

Impressão exata, uma linha, sem stack trace e sem terminar a sessão:

```
Histórico vazio. Ainda não foram efetuados cálculos nesta sessão.
```

- Não é erro: `stdout`, sessão permanece utilizável, `ans` inalterado, prompt disponível
  para a linha seguinte.

### 3.3 Consulta por posição — `historico <posicao>` (alias `history <posicao>`)

Formato idêntico ao de uma linha da listagem:

```
{position}) {expression} = {result}
```

- `posicao` tem de ser um inteiro decimal positivo, sem sinal, sem separadores (`1`, `42`).
- A consulta é **read-only**: não cria registos, não altera `ans`/último resultado, não
  altera `nextPosition`, não altera a ordem nem o conteúdo do histórico.
- Não é aplicado o limite de apresentação (consulta pontual de uma posição).

### 3.4 Posição inexistente

Impressão em `stderr` de uma linha, sem alterar estado:

```
Erro: a posição {valor} não existe no histórico. Posições válidas: 1 a {total}.
```

- Casos cobertos: `posicao > total`, `posicao < 1`, `posicao = 0`, valor negativo, valor não
  inteiro (`historico abc`, `historico 1.5`) → `Erro: posição inválida. Use: historico <numero>.`
- Quando `total = 0`, a mensagem é `Erro: o histórico está vazio.` (não `1 a 0`).
- O histórico **e** o último resultado apresentado ficam exatamente como estavam (AC-6).

---

## 4. Tabela de efeitos por entrada

| Entrada                       | Registo criado | `ans`/último resultado | Histórico | Saída |
| ----------------------------- | -------------- | ---------------------- | --------- | ----- |
| Linha vazia                   | não            | inalterado             | inalterado | inalterada |
| Cálculo bem-sucedido          | **sim**        | atualizado             | append    | inalterada (mesmo texto de hoje) |
| Cálculo com erro de validação | não            | inalterado             | inalterado | erro atual |
| Cálculo com erro de avaliação | não            | inalterado             | inalterado | erro atual |
| `historico`                   | não            | **inalterado**         | inalterado | listagem |
| `historico <posicao>` válida  | não            | **inalterado**         | inalterado | 1 linha |
| `historico <posicao>` inválida| não            | **inalterado**         | inalterado | erro (stderr) |

---

## 5. Ciclo de vida

```
arranque  ->  SessionHistory { records: [], nextPosition: 1 }
...
fim/^D    ->  descartado (nunca escrito em disco)
```

- Duas execuções distintas nunca partilham registos.
- Uma nova sessão começa invariavelmente com histórico vazio, mesmo que a sessão anterior
  tenha tido cálculos (AC-7).
- Não há limite de armazenamento durante a sessão; só a apresentação é limitada.

---

## 6. Pressupostos (assunções a validar)

| # | Pressuposto |
| - | ----------- |
| A1 | O registo é **só em memória**, com âmbito da sessão ativa. Sem ficheiro, sem persistência, sem histórico entre execuções. |
| A2 | `result` é armazenado como a **string formatada já apresentada** ao utilizador; a formatação não é duplicada no histórico. |
| A3 | O `timestamp` é **opcional** e não participa na ordenação nem na apresentação; pode ser omitido pela implementação. |
| A4 | Apenas cálculos **concluídos com sucesso** são registados; tentativas com erro são ignoradas (ver Q1). |
| A5 | Os comandos de consulta (`historico`, `historico <posicao>`) **não** entram no histórico e não alteram o estado da sessão. |
| A6 | A apresentação é texto simples com o formato da secção 3, sem cores nem tabelas, para manter estabilidade em qualquer terminal. |
| A7 | O limite de apresentação é uma constante configurável de valor inicial `20`, aplicada só à listagem. |

## 7. Questões em aberto

| # | Questão | Decisão por omissão até resposta |
| - | ------- | -------------------------------- |
| Q1 | Cálculos com erro de validação/avaliação devem ser registados como tentativa falhada (com campo `erro`) ou ignorados? | **Ignorados** (A4). O modelo não tem campo de erro; se a decisão for registar falhas, é necessária uma extensão compatível (campo opcional `error`) e uma marca na apresentação. |
| Q2 | A listagem deve aceitar filtro/limite explícito (e.g. `historico 5` como "últimos 5" vs. "posição 5")? | Resolvido como **posição**; um limite explícito exigiria outra sintaxe (e.g. `historico --ultimos 5`) — não implementado. |
| Q3 | Nomes dos comandos (`historico`/`history`) e localização das mensagens (PT) — confirmar com o produto. | Mantidos os dois aliases e mensagens em português. |

---

## 8. Rastreabilidade aos critérios de aceitação da User Story

| AC | Como o contrato o cobre |
| -- | ----------------------- |
| AC-1 — cálculo com sucesso cria registo (expressão, resultado, posição) sem alterar output | Secção 1 (campos e tipos) + secção 2 (ponto de captura no passo 7, depois da avaliação e antes da impressão, reutilizando `resultText`). |
| AC-2 — listagem por ordem cronológica com posição, expressão e resultado | Secção 3.1 (formato `{position}) {expression} = {result}`, ordem crescente de `position`). |
| AC-3 — histórico vazio com mensagem explícita e sessão utilizável | Secção 3.2. |
| AC-4 — limite de apresentação com indicação do total | Secção 3.1 (janela dos mais recentes, `HISTORY_PAGE_LIMIT`, rodapé `A mostrar os últimos X de Y registos.`). |
| AC-5 — consulta de posição existente sem alterar estado | Secções 3.3 e 4 (efeitos: nenhum). |
| AC-6 — posição inexistente com erro claro e sem alterar histórico/último resultado | Secção 3.4 + secção 4. |
| AC-7 — nova sessão tem histórico vazio | Secção 5 + invariante 4 da secção 1.1. |

## 9. Referência legível por máquina

O schema JSON do registo está em [`session-history-record.schema.json`](./session-history-record.schema.json)
e pode ser usado em testes de contrato da implementação.
