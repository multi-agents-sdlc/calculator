# calculator

Calculadora de terminal com menu principal, comandos de ajuda e sessão
contínua: o utilizador executa vários cálculos seguidos na mesma execução e
encerra a aplicação de forma controlada.

## Requisitos

- Node.js >= 18 (sem dependências externas)

## Utilização

```bash
npm start
```

Ao arrancar, a aplicação imprime o menu principal com as operações
disponíveis, a sintaxe esperada e os comandos da sessão:

```
Calculadora de terminal — menu principal

Operações disponíveis:
  soma <a> <b>          Adição de dois números               (alias: somar, add, +)
  subtracao <a> <b>     Subtração do primeiro pelo segundo   (alias: subtrair, sub, -)
  multiplicacao <a> <b> Multiplicação de dois números        (alias: multiplicar, mult, mul, *, x)
  divisao <a> <b>       Divisão do primeiro pelo segundo     (alias: dividir, div, /, :)

Sintaxe: <operacao> <operando1> <operando2>
Exemplo: soma 2 3
Números: inteiros ou decimais, com ponto ou vírgula, e sinal opcional (ex.: 2, -3.5, 0,25).

Comandos da sessão:
  ajuda, help, ? — mostra novamente este menu
  sair, exit, quit — encerra a aplicação
```

### Comandos

| Comando | Efeito |
| --- | --- |
| `<operacao> <a> <b>` | Executa o cálculo e devolve ao estado de espera |
| `ajuda`, `help`, `?` | Reimprime o menu principal (a sessão mantém-se ativa) |
| `sair`, `exit`, `quit` | Mostra mensagem de despedida e termina com código de saída 0 |
| linha vazia | Informa que a entrada está vazia e volta a aguardar comando |

Comandos desconhecidos e operandos inválidos produzem uma mensagem de erro
objetiva sem terminar a sessão.

## Estrutura

- `src/operations.js` — registo único das operações suportadas (fonte do menu).
- `src/parser.js` — classificação da linha de comandos (ajuda, saída, operação, erros).
- `src/calculator.js` — execução das operações e formatação de resultados.
- `src/menu.js` — composição do texto do menu principal.
- `src/session.js` — ciclo da sessão, independente de stdin/stdout.
- `src/cli.js` — ligação da sessão a `readline` (entrada/saída real).

O menu é gerado a partir de `OPERATIONS`, pelo que nunca anuncia operações
que a aplicação não saiba executar.

## Desenvolvimento

```bash
npm run typecheck   # valida imports e exportações de todos os módulos
npm test            # corre a suite (node:test)
```
