# calculator

Calculadora de terminal com menu interactivo: permite executar vários cálculos
seguidos na mesma sessão e encerrar de forma controlada.

## Requisitos

- Node.js >= 18 (sem dependências externas)

## Utilização

```bash
npm start
```

No arranque é apresentado um menu numerado com as operações disponíveis, o
comando de ajuda e o comando de saída:

```
=== Calculadora ===
Operações disponíveis:
  1 - Soma (+)
  2 - Subtracção (-)
  3 - Multiplicação (×)
  4 - Divisão (÷)
Comandos:
  h - ajuda
  s - sair
```

1. Introduza o número da operação (1-4).
2. Introduza os operandos pedidos (inteiros ou decimais; `2,5` e `3.5` são aceites).
3. O resultado é apresentado no formato `Resultado: A <op> B = R` e o menu volta a
   ser mostrado, sem terminar a aplicação.

## Comandos

| Comando | Efeito |
| --- | --- |
| `h`, `help`, `ajuda`, `?` | Apresenta a ajuda com operações, comandos e forma de sair |
| `s`, `sair`, `q`, `quit`, `exit` | Apresenta mensagem de encerramento e termina com código de saída 0 |

## Encerramento controlado

A sessão termina sempre com código de saída `0` e sem stack trace quando:

- o utilizador introduz o comando de saída (mensagem `A encerrar a calculadora. Até breve!`);
- a entrada padrão é fechada, ou seja, EOF (mensagem `Entrada terminada (EOF). A encerrar a calculadora.`),
  tanto durante a escolha no menu como durante a introdução de um operando.

Depois do comando de saída não são apresentados novos menus nem pedidos de entrada.

## Erros de utilização e de domínio

Erros não terminam a sessão: é apresentada uma mensagem específica e o menu
volta a ser mostrado.

- Opção inexistente, vazia ou não numérica: `Opção inexistente: 9. ...`
- Operando inválido: `Erro: "abc" não é um número válido. ...`
- Divisão por zero: `Erro: Não é possível dividir por zero.`

## Estrutura

| Ficheiro | Responsabilidade |
| --- | --- |
| `src/errors.js` | `DomainError` (violação de regra de negócio) |
| `src/calculator.js` | Domínio: operações, cálculo e formatação de números |
| `src/menu.js` | Apresentação: menu, ajuda e interpretação de escolhas/operandos |
| `src/session.js` | Ciclo interactivo, com I/O injectado (testável) |
| `src/main.js` | Ponto de entrada e código de saída do processo |

## Testes

```bash
npm test        # node --test
npm run typecheck
```
