# calculator

Calculadora de linha de comandos (consola) que resolve as quatro operações
aritméticas básicas — adição, subtração, multiplicação e divisão — sem rede,
autenticação, permissões especiais ou acesso a ficheiros externos.

## Requisitos

- Node.js >= 20 (sem dependências externas).

## Arranque

```bash
pnpm start          # equivalente a: node src/cli.js
```

## Formato de entrada

`<número> <operador> <número>`

- Operadores aceites: `+`, `-`, `*`, `/`.
- Operandos podem ser inteiros, decimais (separador `.`) e negativos.
- Os espaços entre os três tokens são flexíveis (um ou mais).

```text
> 2 + 3
5
> 7.5 / 2
3.75
> -5 + 2
-3
```

O resultado de cada cálculo aparece na linha seguinte e a aplicação fica
disponível para um novo cálculo.

## Comando de saída

- `sair` (também aceita `exit` e `quit`, sem distinguir maiúsculas).
- `EOF` / `Ctrl+D` encerra de forma limpa.

Em ambos os casos a aplicação termina com código de saída `0`.

## Erros

Os erros nunca terminam a aplicação e nunca mostram um resultado numérico:

- Divisão por zero (ex.: `5 / 0`) → mensagem a indicar que a divisão por zero
  não é permitida.
- Entrada inválida (ex.: `abc + 2`, `5 ^ 2`, `5 +`) → mensagem a indicar o
  formato esperado `<número> <operador> <número>`.

## Testes

Comando único para executar toda a suite (operações, parser, mensagens de erro,
formatação e ciclo de consola):

```bash
pnpm test           # equivalente a: node --test tests/
```

Modo de observação durante o desenvolvimento:

```bash
pnpm test:watch
```

Cobertura da suite:

- `tests/operations.test.js` — as quatro operações com inteiros, decimais e
  negativos; divisão por zero a devolver erro de domínio (e não um valor).
- `tests/parser.test.js` — formato válido com espaços variáveis, operador
  desconhecido, operando não numérico e tokens em falta/excesso.
- `tests/messages.test.js` — mapeamento erro → mensagem de utilizador.
- `tests/format.test.js` — formatação consistente de decimais e negativos.
- `tests/console.test.js` — integração do ciclo: sucesso, iteração após erro,
  ordem das saídas e código de saída `0`.
- `tests/cli.test.js` — a aplicação real (`node src/cli.js`) com validade,
  invalidade, `sair` e `EOF`.

## Estrutura

```text
src/
  cli.js               # entrypoint de consola
  console/
    session.js         # máquina de estados por linha (sem I/O)
    runner.js          # ciclo de leitura/escrita e código de saída
  domain/
    errors.js          # códigos de erro de domínio
    operations.js      # as quatro operações e `calculate`
    parser.js          # `<número> <operador> <número>`
    messages.js        # erro → mensagem de utilizador
    format.js          # formatação do resultado
tests/                 # suite automatizada (node:test)
```
