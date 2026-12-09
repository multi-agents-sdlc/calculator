# calculator

Calculadora de consola com menu interactivo para **adição, subtração,
multiplicação e divisão**. Corre em Node.js 20+ sem dependências externas.

## Requisitos

- Node.js >= 20

## Como executar

```bash
npm start
```

Equivalente directo (sem npm):

```bash
node src/index.js
```

Também é possível usar `pnpm start` / `yarn start`.

### Menu

```
=== Calculadora ===
  1 - Adição
  2 - Subtração
  3 - Multiplicação
  4 - Divisão
  0 - Sair
```

Escolha o número da operação, introduza os dois operandos e o resultado é
apresentado de imediato. A aplicação volta ao menu e mantém-se disponível
para novas operações.

Exemplo de sessão:

```
Escolha uma opção: 3
Primeiro número: 4
Segundo número: 3
Resultado: 12
```

Regras de entrada:

- os operandos devem ser números decimais (`4`, `-2.5`, `1e3`);
- a divisão por zero é recusada com uma mensagem de erro clara
  (`Erro: não é possível dividir por zero...`) e a aplicação continua a
  funcionar;
- uma opção de menu ou um operando inválido produz uma mensagem de erro
  compreensível, sem terminar a aplicação;
- a opção `0` (ou `Ctrl+D`) encerra a aplicação sem erro.

## Testes

```bash
npm test
```

Corre a suite com o test runner nativo do Node (`node --test`).
Para execução contínua durante o desenvolvimento:

```bash
npm run test:watch
```

## Estrutura

```
src/
  domain/       regras aritméticas puras e erros de domínio
  app/          caso de uso (parsing dos operandos + avaliação)
  cli/          menu e ciclo interactivo (IO injectável)
  index.js      entrada da aplicação (readline)
test/           testes de domínio, aplicação e CLI
```
