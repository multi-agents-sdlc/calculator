# calculator

Calculadora de terminal com sessão interativa.

## Comandos da sessão interativa

| Comando | Descrição |
| --- | --- |
| `<expressão>` | Avalia a expressão e mostra o resultado (ex.: `2+3` → `5`). |
| `help` | Mostra a ajuda integrada da CLI. |
| `history [N]` | Lista os cálculos bem-sucedidos da sessão ativa. |
| `exit` | Termina a sessão. |

## Histórico de cálculos (`history`)

Cada expressão avaliada com sucesso numa sessão interativa é registada no
histórico da sessão, com a expressão tal como foi submetida, o resultado
devolvido e a posição cronológica seguinte. A numeração começa em `1` e cada
entrada é apresentada como `posição. expressão = resultado`, por exemplo:

```
> 2+3
5
> 10/4
2.5
> history
1. 2+3 = 5
2. 10/4 = 2.5
```

O resultado apresentado é o texto/valor devolvido no momento do cálculo
original; a expressão não é recalculada quando o histórico é consultado.

### Sintaxe

```
history          # apresenta as 20 entradas mais recentes
history N        # apresenta as N entradas mais recentes (N inteiro positivo)
```

### Limite por omissão

`history` sem argumentos apresenta apenas as **20 entradas mais recentes** (limite
por omissão de 20), por ordem cronológica crescente. A numeração original de cada
entrada é sempre preservada, pelo que uma listagem truncada começa no número da
entrada mais antiga apresentada:

```
> history
6. 1+1 = 2
7. 2+2 = 4
...
25. 12*2 = 24
(existem 5 cálculos anteriores não apresentados)
```

O argumento `N` limita a listagem às `N` entradas mais recentes, mantendo a
numeração original de cada entrada:

```
> history 3
3. 7*6 = 42
4. 9-4 = 5
5. 8/2 = 4
```

### Histórico vazio

Se a sessão ainda não tem nenhum cálculo bem-sucedido, `history` apresenta a
mensagem

```
Sem cálculos registados nesta sessão.
```

e termina com código de saída `0`.

### Argumento inválido

`history abc`, `history -1` e `history 0` não são aceites: é apresentada a
mensagem de erro de utilização

```
Utilização: history [N] (N deve ser um inteiro positivo)
```

e o comando termina com código de saída diferente de `0`. Nenhuma entrada do
histórico é alterada nem removida.

### O que é registado

- Apenas cálculos avaliados com **sucesso**, com a expressão tal como foi
  submetida, o resultado devolvido e a posição cronológica seguinte.

Não são registados:

- Expressões com erro (sintaxe inválida ou divisão por zero) — a mensagem de
  erro mantém-se inalterada e o histórico anterior não é corrompido.
- Comandos de consulta (`help`, `history`, `history N`).

### Natureza efémera

O histórico existe apenas em memória e está restrito à sessão interativa ativa
(não há persistência). Ao iniciar uma nova sessão o histórico começa vazio, mesmo
que tenham sido efetuados cálculos em execuções anteriores da calculadora.
