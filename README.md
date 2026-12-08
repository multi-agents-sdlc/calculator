# calculator

Calculadora de terminal com sessão interativa: arranca uma vez e permite
executar vários cálculos consecutivos até ao comando de encerramento.

## Uso

```bash
pnpm start        # ou: node src/index.js
```

Ao arrancar é apresentado o menu com as operações disponíveis, a sintaxe
esperada e o comando de encerramento:

```
Calculadora — menu principal

Sintaxe: <número> <operador> <número>    (ex.: 2 + 3)

Operadores disponíveis:
  +            soma            ex.: 2 + 3
  -            subtração       ex.: 7 - 4
  * ou x       multiplicação   ex.: 6 * 5
  / ou ÷       divisão         ex.: 8 / 2

Comandos:
  ajuda, help  mostra este menu
  sair, exit, quit  encerra a sessão
```

Sessão de exemplo:

```
> 2 + 3
2 + 3 = 5
> 10 / 4
10 / 4 = 2.5
> 8 / 0
Erro: Divisão por zero não é permitida.
> sair
Sessão terminada. À próxima!
```

## Estrutura

- `src/cli/session.js` — loop de sessão (ler → avaliar → responder). Controla
  apenas o ciclo de vida: menu inicial, estado de espera, entrada vazia, erros
  não fatais e encerramento controlado (código de saída `0`).
- `src/cli/processor.js` — processador de comandos injectado: parsing da
  expressão, formatação do resultado e reconhecimento do comando de
  encerramento.
- `src/cli/terminal-io.js` — adapter de `readline` (contrato `SessionIo`),
  com `close()` para não deixar input bloqueado.
- `src/domain/calculator.js` / `src/domain/errors.js` — núcleo aritmético e
  erros de domínio com `code` estável.
- `src/index.js` — ponto de entrada que compõe as peças e define `process.exitCode`.

O loop depende apenas dos contratos `SessionIo` e `CommandProcessor`, pelo que
parsing e comando de encerramento podem evoluir (subtasks de #99/#101) sem
alterar `session.js`.

## Testes

```bash
pnpm test         # node --test
pnpm typecheck    # node --check em todos os módulos
```
