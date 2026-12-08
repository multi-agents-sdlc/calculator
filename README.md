# calculator

Calculadora em terminal.

## Menu interactivo

O ciclo principal apresenta um menu numerado com as operações disponíveis e
lê uma escolha da entrada padrão. A leitura e a validação da escolha vivem em
`src/menu/` e são independentes do terminal (o I/O está isolado em
`createMenuReader`).

| Ficheiro | Responsabilidade |
| --- | --- |
| `src/menu/catalog.js` | Catálogo de operações, comandos aceites e texto de ajuda. |
| `src/menu/parseChoice.js` | Normalização e validação da escolha, devolvendo uma intenção. |
| `src/menu/input.js` | Leitura de linhas da entrada padrão, incluindo o tratamento de EOF. |

### Contrato do parsing

`parseMenuChoice(linha)` devolve sempre uma intenção e nunca lança excepções:

| Entrada | Intenção |
| --- | --- |
| Número de uma operação do catálogo | `{ type: 'operation', operation, operationId }` |
| `ajuda` / `help` / `h` / `?` | `{ type: 'help' }` |
| `sair` / `exit` / `quit` / `q` | `{ type: 'exit' }` |
| Vazio, não numérico, não inteiro ou fora do intervalo | `{ type: 'error', code, message }` |

A normalização remove acentos, colapsa espaços, apara as extremidades e passa a
minúsculas, pelo que `  Sair ` e `AJUDA` são comandos válidos.

`nextIntent(reader)` devolve `null` quando a entrada termina (EOF) ou o fluxo
falha, sinalizando ao ciclo principal que deve encerrar com código de sucesso
sem apresentar stack trace.

## Testes

```bash
npm test
```
