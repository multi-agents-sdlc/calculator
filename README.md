# calculator

Calculadora de consola com as quatro operações aritméticas básicas (`+`, `-`, `*`, `/`).

Aplicação local: não requer autenticação, permissões especiais, rede nem acesso a
ficheiros externos para efetuar cálculos.

## Requisitos

- Node.js >= 18 (sem dependências externas — usa apenas a biblioteca padrão).

## Arranque

```bash
npm start
```

Equivalente direto:

```bash
node src/main.js
```

## Formato de entrada

Uma linha por cálculo, no formato:

```
<número> <operador> <número>
```

- operadores suportados: `+`, `-`, `*`, `/`
- espaços variáveis (`2+3`, `2 + 3`, `  2   +   3  ` são válidos)
- operandos decimais com `.` ou `,` (`7.5 / 2` → `3.75`)
- operandos negativos (`-5 + 2` → `-3`)

Exemplos:

```
$ npm start
Calculadora: introduza <número> <operador> <número> (ex.: 2 + 3). Escreva "sair" para terminar.
> 2 + 3
5
> 7.5 / 2
3.75
> -5 + 2
-3
> 5 / 0
Erro: a divisão por zero não é permitida. Introduza um divisor diferente de 0.
> abc + 2
Entrada inválida. Use o formato <número> <operador> <número>, por exemplo "2 + 3".
> sair
Aplicação terminada. Até à próxima.
```

Após cada cálculo (ou erro) a aplicação fica disponível para um novo cálculo.

## Comando de saída

- `sair` — termina de forma limpa com código de saída `0`;
- `Ctrl+D` (EOF) — termina igualmente com código de saída `0`.

## Testes

Comando único que executa toda a suite (operações, parser, mensagens de erro e
ciclo de consola):

```bash
npm test
```

O resultado é reportado no terminal pelo test runner nativo do Node
(`node --test tests/`). Para correr em modo watch:

```bash
npm run test:watch
```

Verificação de módulos (equivalente a typecheck num projeto JS sem dependências):

```bash
npm run typecheck
```

Cobertura da suite:

| Ficheiro | Âmbito |
| --- | --- |
| `tests/operations.test.js` | adição, subtração, multiplicação e divisão com inteiros, decimais e negativos; divisão por zero e operandos inválidos devolvem erro de domínio |
| `tests/expression-parser.test.js` | formato válido com espaços variáveis, operador desconhecido, operando não numérico, tokens em falta |
| `tests/number-format.test.js` | `3.75` sem arredondamento silencioso, separador decimal consistente, `-3` |
| `tests/error-messages.test.js` | mapeamento erro de domínio → mensagem de utilizador |
| `tests/console-app.test.js` | integração do ciclo de consola: sucesso, erro e iteração seguinte, `sair`, EOF e código de saída `0` |

## Estrutura

```
src/
  domain/        regras de negócio puras (operações, erros, formatação)
  parser/        interpretação da linha introduzida
  console/       sessão (lógica) e ciclo de consola (adaptador de I/O)
  main.js        entrada: liga readline/stdout ao ciclo
tests/           suite automatizada (node:test)
```
