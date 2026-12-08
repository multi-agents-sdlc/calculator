# calculator

Calculadora simples (soma, subtração, multiplicação e divisão) com validação
segura e amigável de entradas inválidas.

## Utilização

```bash
pnpm start
```

Formato de submissão: `<valor> <operador> <valor>` (ex.: `2 + 3`).
Escreve `sair` para terminar a sessão.

```
$ 2 + 3
2 + 3 = 5
> 5 % 3
ERRO: Operador "%" inválido. Operadores suportados: +, -, *, /.
> 8 / 0
ERRO: Não é possível dividir por zero. Introduz um divisor diferente de zero.
> 8 / 2
8 / 2 = 4
```

## Operadores suportados

A lista válida vem do catálogo em `src/catalog.js` (`OPERATORS`), que é a única
fonte de verdade. É usada pela validação, pelo cálculo e pelas mensagens de erro.

| Símbolo | Operação       |
| ------- | -------------- |
| `+`     | soma           |
| `-`     | subtração      |
| `*`     | multiplicação  |
| `/`     | divisão        |

Não existem aliases: `%`, `x`, `abc`, `++`, string vazia e símbolos desconhecidos
são rejeitados. A normalização de entrada limita-se a remover espaços em branco
à volta do operador.

## Erros tratados

| Código                    | Situação                                  |
| ------------------------- | ----------------------------------------- |
| `OPERATOR_REQUIRED`       | operador em falta ou vazio                |
| `OPERATOR_INVALID`        | operador inexistente ou não suportado     |
| `OPERAND_REQUIRED`        | operando em falta ou vazio                |
| `OPERAND_NOT_NUMERIC`     | operando com texto não numérico           |
| `DIVISION_BY_ZERO`        | divisor igual a zero                      |
| `RESULT_NOT_REPRESENTABLE`| resultado não representável               |
| `UNEXPECTED`              | falha inesperada (mensagem genérica)      |

As mensagens são apresentadas ao utilizador final sem stack trace, nomes de
exceções ou tipos internos, e nunca terminam a aplicação: a submissão seguinte
é processada na mesma sessão.

## Desenvolvimento

```bash
pnpm typecheck   # verificação de sintaxe dos módulos
pnpm test        # node --test test/
```

Sem dependências externas: apenas `node:test`, `node:assert` e `node:readline`.
