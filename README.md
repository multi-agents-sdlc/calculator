# calculator

Calculadora executada no terminal, com sessão interactiva: vários cálculos
seguidos na mesma execução e encerramento controlado.

## Utilização

```bash
npm install
npm start
```

No arranque é apresentado o menu com as operações disponíveis, a sintaxe
esperada e o comando de encerramento:

```
Operações disponíveis:
  soma <operando1> <operando2>            ex.: soma 2 3            (+)
  subtracao <operando1> <operando2>       ex.: subtracao 7 2       (-)
  multiplicacao <operando1> <operando2>   ex.: multiplicacao 4 2.5 (×)
  divisao <dividendo> <divisor>           ex.: divisao 10 4        (÷)

Comandos:
  ajuda | help                            mostra este menu
  sair | exit | quit                      encerra a aplicação
```

Aliases e símbolos também são aceites (`add`, `sub`, `mult`, `div`, `+`, `-`,
`*`, `/`). Os operandos podem ser inteiros ou decimais, com ponto ou vírgula
(`2`, `-3.5`, `0.25`, `2,5`).

## Comportamento

- Cada cálculo apresenta o resultado e regressa ao estado de espera de novo
  comando: N cálculos consecutivos numa única execução.
- Erros de utilizador (comando desconhecido, operandos inválidos, argumentos em
  falta ou a mais, divisão por zero, entrada vazia) são apresentados como uma
  mensagem objectiva que indica, quando aplicável, a sintaxe correcta — e a
  sessão continua activa.
- `sair`/`exit`/`quit` apresenta mensagem de despedida, liberta o input
  (`readline`) e termina com código de saída `0`. O fim do input (EOF) também
  encerra a sessão de forma limpa com código `0`.

## Estrutura

```
src/domain/operations.ts   regras de cálculo e invariantes (divisão por zero)
src/cli/parseCommand.ts    parsing da linha -> comando | erro classificado
src/cli/errors.ts          catálogo de códigos de erro do terminal
src/cli/messages.ts        catálogo central de mensagens (menu, erros, resultados)
src/cli/session.ts         loop da sessão e código de saída
src/cli/main.ts            ligação ao stdin/stdout via readline
```

## Verificação

```bash
npm run typecheck
npm test
```
