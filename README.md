# calculator

Calculadora de terminal com sessão interactiva e histórico dos cálculos
efectuados na própria sessão.

## Utilização

```bash
npm start
```

Dentro da sessão:

| Comando       | Descrição                                              |
| ------------- | ------------------------------------------------------ |
| `<expressão>` | Avalia a expressão (ex.: `2+3`, `(10-4)/3`, `2^10`).    |
| `history`     | Lista os cálculos da sessão (até 20 entradas).          |
| `history N`   | Lista as `N` entradas mais recentes.                    |
| `help`        | Mostra a ajuda.                                         |
| `exit`        | Termina a sessão.                                       |

O histórico vive apenas em memória: cada nova sessão começa vazia.

## Formato da listagem

A listagem é apresentada em três colunas alinhadas verticalmente — índice,
expressão e resultado:

```
  #  Expressão    Resultado
---  -----------  -----------
  1  2+3                    5
  2  10/4                 2.5
  3  (10-4)/3*2              4
```

- A largura de cada coluna é calculada a partir do conteúdo apresentado.
- A coluna da expressão está limitada a 40 caracteres (`DEFAULT_MAX_EXPRESSION_WIDTH`);
  expressões mais longas são truncadas com `…` na apresentação, mas o histórico
  em memória mantém sempre o texto completo.
- O resultado é o mesmo texto devolvido na resposta imediata do cálculo (nunca é
  recalculado nem reformatado).
- Quando existem mais entradas do que as apresentadas, é indicado quantas ficaram
  de fora (`A mostrar 20 de 25 entradas; 5 entradas anteriores não apresentadas.`)
  mantendo a numeração original.
- Não são emitidos códigos ANSI, pelo que a saída é legível quando redireccionada
  para um ficheiro: `history > calculos.txt`.
- Sem cálculos registados, a listagem devolve `Sem cálculos registados nesta sessão.`
  e o comando termina com código de saída `0`.

## Testes

```bash
npm test
npm run check
```
