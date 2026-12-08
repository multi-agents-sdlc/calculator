# calculator

Calculadora de terminal com sessão interativa. Cada cálculo bem-sucedido fica
registado num histórico **em memória**, consultável com `history` dentro da
própria sessão.

## Utilização

```bash
npm start          # abre a sessão interativa
echo '2+3' | npm start
```

Comandos:

| Comando       | Comportamento                                                        |
| ------------- | -------------------------------------------------------------------- |
| `<expressão>` | Avalia (`+ - * /`, parênteses, sinal unário) e regista no histórico.  |
| `history`     | Lista as 20 entradas mais recentes, por ordem crescente.              |
| `history N`   | Lista apenas as N entradas mais recentes.                             |
| `help`        | Mostra a ajuda.                                                       |
| `sair`        | Termina a sessão.                                                     |

## Histórico da sessão

- Numeração cronológica a partir de 1, preservada mesmo quando a listagem é
  truncada (`history` mostra no máximo 20 entradas e avisa quantas ficaram
  ocultas).
- Só cálculos **bem-sucedidos** são registados: erros de sintaxe e divisão por
  zero mantêm a mensagem de erro e não tocam no histórico.
- Cada entrada guarda o texto exato do resultado devolvido no momento do
  cálculo (`History.adicionar` recebe a string já formatada); a listagem nunca
  recalcula a expressão.
- Os comandos de consulta (`history`, `history N`, `help`) não entram no
  histórico.
- O histórico é apenas em memória: cada sessão nova começa vazia
  (`Session` limpa o histórico no arranque).
- Argumentos inválidos (`history abc`, `history -1`, `history 0`) apresentam
  erro de utilização e terminam com código de saída `2`.

## Estrutura

| Ficheiro            | Responsabilidade                                              |
| ------------------- | ------------------------------------------------------------- |
| `src/history.js`    | Registo em memória: `adicionar`, `listarUltimos`, `limpar`, `total`. |
| `src/evaluator.js`  | Avaliação de expressões e formatação do resultado.            |
| `src/session.js`    | Caso de uso da sessão: comandos + registo no histórico.       |
| `src/cli.js`        | Adaptador stdin/stdout (funciona com e sem TTY).              |

## Testes

```bash
npm test     # node --test (unitários, integração e CLI sem TTY)
npm run check # verificação sintática dos módulos
```

Os testes não dependem de TTY, relógio, rede ou ordem de execução: a entrada é
canalizada e a saída é capturada.
