# Calculator

Calculadora de consola (CLI) com as quatro operações aritméticas básicas: adição,
subtração, multiplicação e divisão.

Aplicação local: não requer autenticação, permissões especiais, rede nem acesso a
ficheiros externos para efetuar cálculos.

## Requisitos

- Node.js >= 20 (sem dependências externas)

## Arranque

```bash
npm start
```

Equivalente direto:

```bash
node src/main.js
```

## Utilização

A aplicação apresenta o prompt `> ` e fica em ciclo: lê uma expressão, calcula,
imprime o resultado e volta ao prompt — sem reiniciar entre cálculos.

```
> 2 + 3
5
> 7.5 / 2
3.75
> -5 + 2
-3
> sair
```

### Formato de entrada aceite

```
<número> <operador> <número>
```

- Operadores suportados: `+`, `-`, `*`, `/`
- Números inteiros, decimais (separador `.`) e negativos: `6 * 7`, `7.5 / 2`, `-5 + 2`
- Os espaços em torno do operador são opcionais (`2+3` é aceite)
- O separador decimal no output é sempre `.`, sem arredondamento para inteiro

### Comandos

| Comando | Efeito |
| --- | --- |
| `ajuda` | Mostra o formato aceite, os operadores e o comando de saída (case-insensitive) |
| `sair` | Termina a aplicação com código de saída 0 (case-insensitive: `SAIR`, `Sair`, …) |
| `Ctrl+D` (EOF) | Termina a aplicação de forma limpa com código de saída 0 |

Uma linha vazia é ignorada: nada é calculado e o prompt volta a aparecer.

### Erros

Erros de input nunca terminam a aplicação — é apresentada uma mensagem e o prompt
volta a aparecer:

```
> 5 / 0
Erro: divisão por zero não é permitida.
> abc + 2
Erro: expressão inválida: formato esperado <número> <operador> <número> (ex.: 2 + 3).
```

## Testes

```bash
npm test
```

Verificação de sintaxe dos módulos:

```bash
npm run typecheck
```

## Estrutura

| Módulo | Responsabilidade |
| --- | --- |
| `src/main.js` | Ligação ao terminal (stdin/stdout) e código de saída |
| `src/repl.js` | Ciclo interativo: prompt, comandos (`ajuda`, `sair`), erros e repetição |
| `src/parser.js` | Interpretação de `<número> <operador> <número>` |
| `src/operations.js` | Operações aritméticas e operadores suportados |
| `src/format.js` | Formatação do resultado (`5`, `3.75`, `-3`) |
| `src/errors.js` | Erros de domínio (`divisão por zero`, expressão inválida) |
