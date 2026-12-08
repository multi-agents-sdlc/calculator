# calculator

Calculadora de terminal com sessão interativa em Node.js (sem dependências externas).

## Uso

```bash
npm start          # inicia a sessão interativa
```

Dentro da sessão:

```
> 2+3
5
> history
1) 2+3 = 5
> history 1
1) 2+3 = 5
> exit
```

## Comandos

| Comando     | Comportamento                                                                 |
| ----------- | ----------------------------------------------------------------------------- |
| `<expr>`    | Avalia a expressão aritmética e regista o cálculo no histórico da sessão.      |
| `history`   | Lista os cálculos por ordem cronológica crescente (as 20 entradas mais recentes). |
| `history N` | Lista as `N` entradas mais recentes, preservando a numeração original.         |
| `help`      | Mostra a ajuda.                                                               |
| `exit`      | Termina a sessão.                                                             |

## Regras do histórico

- O histórico é **apenas em memória**: cada nova sessão começa vazia.
- Só cálculos avaliados com sucesso são registados (expressão tal como submetida, resultado
  devolvido e posição cronológica).
- Comandos de consulta (`history`, `help`) nunca são registados.
- O resultado apresentado é o valor guardado no momento do cálculo, sem recálculo.
- Sessão sem cálculos: `Sem cálculos registados nesta sessão.` (código de saída `0`).
- Quando existem mais entradas do que o limite, é indicado quantas ficaram por apresentar e a
  numeração original é preservada.

## Validação do argumento `N`

`history N` aceita apenas inteiros positivos (`N >= 1`). Texto (`history abc`), decimais
(`history 2.5`), zero (`history 0`), negativos (`history -1`) e argumentos extra
(`history 3 4`) são rejeitados com:

```
Uso: history [N] — N deve ser um inteiro positivo.
```

A mensagem é escrita no canal de erro habitual da CLI e o código de saída é diferente de `0`
(`2`). O histórico não é alterado e a sessão interativa continua disponível. `N` maior do que
o total de entradas devolve todas as entradas existentes, sem erro.

## Estrutura

```
src/evaluator.js   avaliação de expressões (mensagens de erro estáveis)
src/history.js     histórico em memória + validação/parsing do argumento N
src/session.js     sessão interativa (fronteira de transporte da CLI)
src/cli.js         ponto de entrada
tests/             testes com o test runner nativo do Node (node:test)
```

## Scripts

```bash
npm test           # testes
npm run typecheck  # verificação de sintaxe dos módulos (node --check)
npm run lint       # alias de typecheck
```
