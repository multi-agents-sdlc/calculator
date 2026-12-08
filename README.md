# calculator

Calculadora de terminal com sessão interactiva: menu de ajuda, múltiplos cálculos
consecutivos e encerramento controlado.

## Utilização

```bash
npm start
```

A aplicação apresenta o menu de comandos e fica à espera de input:

```text
Calculadora — comandos disponíveis
Sintaxe: <operacao> <operando1> <operando2>

Operações:
  soma            soma dois números   (ex.: soma 2 3)
  subtracao       ...
  multiplicacao   ...
  divisao         ...

Sessão:
  ajuda           mostra este menu   (alias: help, ?)
  sair            encerra a sessão   (alias: exit, quit)
```

### Comportamento

- **Menu no arranque**: as operações, a sintaxe e o comando de encerramento são
  apresentados assim que a aplicação inicia (e a cada `ajuda`).
- **Cálculos consecutivos**: cada comando devolve `Resultado: <valor>` e a
  sessão regressa ao estado de espera, sem reiniciar a aplicação.
- **Entrada inválida**: é apresentada uma mensagem `Erro: <motivo>` e a sessão
  continua activa.
- **Entrada vazia**: nada é calculado; é impressa uma mensagem a indicar que a
  entrada está vazia.
- **Encerramento**: `sair` / `exit` / `quit` imprime a mensagem de despedida,
  fecha a interface de leitura (`readline`) e termina o processo com código `0`.
  Não há leituras de input pendentes nem terminal bloqueado.
- **EOF** (input fechado sem comando de encerramento): a sessão termina também
  com código `0`.

## Estrutura

| Caminho | Responsabilidade |
| --- | --- |
| `src/index.js` | Ponto de entrada; única camada que usa stdin/stdout e define o código de saída. |
| `src/cli/session.js` | Ciclo da sessão: menu, leitura de comandos, despacho e encerramento limpo. |
| `src/cli/commands.js` | Reconhecimento dos comandos de sessão (`sair`, `ajuda`, entrada vazia, cálculo). |
| `src/cli/messages.js` | Textos do terminal (menu, erros, despedida). |
| `src/application/evaluate.js` | Operações aritméticas e validação de operandos. |

## Qualidade

```bash
npm run typecheck   # verificação estática (sintaxe + imports) sem dependências
npm test            # node:test — unitários da sessão + integração do CLI real
```
