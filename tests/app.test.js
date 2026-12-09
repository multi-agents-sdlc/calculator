import test from 'node:test';
import assert from 'node:assert/strict';

import { createCalculatorApp, EXIT_CODE_OK } from '../src/app.js';
import { EXIT_COMMAND, INPUT_FORMAT, MESSAGES } from '../src/messages.js';

/**
 * Cria a aplicação com uma saída em memória e devolve um helper para inspecionar
 * o texto escrito e para alimentar linhas como se fossem introduzidas no
 * terminal. Nenhum processo, TTY ou stream real é necessário.
 */
function createHarness(options = {}) {
  /** @type {string[]} */
  const chunks = [];
  const handled = [];
  const app = createCalculatorApp({
    write: (text) => chunks.push(text),
    handleExpression: (expression) => {
      handled.push(expression);
      return `eco:${expression}`;
    },
    ...options,
  });

  return {
    app,
    handled,
    output: () => chunks.join(''),
    reset: () => {
      chunks.length = 0;
    },
  };
}

test('start() apresenta mensagem inicial com formato e comando de saída', () => {
  const { app, output } = createHarness();

  app.start();

  const text = output();
  assert.match(text, /Calculadora de consola/);
  assert.ok(text.includes(INPUT_FORMAT), 'deve indicar o formato de entrada');
  assert.ok(text.includes(EXIT_COMMAND), 'deve indicar o comando de saída');
  assert.ok(text.endsWith(MESSAGES.prompt), 'deve terminar com o prompt');
});

test('a aplicação começa ativa e só termina quando solicitada', async () => {
  const { app, output } = createHarness();

  app.start();
  app.handleLine('2 + 3');

  assert.equal(app.isStopped, false, 'deve permanecer ativa após um cálculo');
  assert.match(output(), /eco:2 \+ 3\n> $/, 'deve reapresentar o prompt');

  app.handleLine(EXIT_COMMAND);
  assert.equal(app.isStopped, true);
  assert.equal(await app.completion, EXIT_CODE_OK);
});

test('linhas vazias ou só com espaços são ignoradas sem cálculo', () => {
  const { app, handled, output } = createHarness();

  app.start();
  output();
  app.handleLine('');
  app.handleLine('    ');

  assert.deepEqual(handled, [], 'não deve processar linhas vazias');
  assert.equal(output(), MESSAGES.prompt + MESSAGES.prompt);
});

test('a linha é normalizada (trim) antes de ser processada', () => {
  const { app, handled } = createHarness();

  app.handleLine('   7.5 / 2   ');

  assert.deepEqual(handled, ['7.5 / 2']);
});

test('o comando de saída termina com código 0 e é insensível a maiúsculas', async () => {
  const { app, handled, output } = createHarness();

  app.start();
  app.handleLine('SAIR');

  assert.equal(app.isStopped, true);
  assert.deepEqual(handled, [], 'não deve calcular o comando de saída');
  assert.ok(output().endsWith(MESSAGES.farewell));
  assert.equal(await app.completion, EXIT_CODE_OK);
});

test('terminar por EOF (stop) devolve 0 e é idempotente', async () => {
  const { app, output } = createHarness();

  app.start();
  output();
  app.stop();
  app.stop();
  app.handleLine('2 + 3');

  assert.equal(await app.completion, EXIT_CODE_OK);
  assert.equal(output(), MESSAGES.farewell, 'não deve aceitar entradas após terminar');
});

test('um erro no handler não termina a aplicação nem propaga exceção', async () => {
  const { app, output } = createHarness({
    handleExpression: () => {
      throw new Error('falha simulada');
    },
  });

  app.start();
  app.handleLine('2 + 3');

  assert.equal(app.isStopped, false);
  assert.match(output(), /erro inesperado/i);
  assert.ok(output().endsWith(MESSAGES.prompt), 'deve permanecer disponível');

  app.handleLine(EXIT_COMMAND);
  assert.equal(await app.completion, EXIT_CODE_OK);
});

test('sem handler injetado o cálculo está indisponível mas a aplicação continua ativa', async () => {
  /** @type {string[]} */
  const chunks = [];
  const app = createCalculatorApp({ write: (text) => chunks.push(text) });

  app.start();
  app.handleLine('2 + 3');

  assert.match(chunks.join(''), /ainda não disponível/i);
  assert.equal(app.isStopped, false);

  app.handleLine(EXIT_COMMAND);
  assert.equal(await app.completion, EXIT_CODE_OK);
});

test('createCalculatorApp valida as dependências obrigatórias', () => {
  // @ts-expect-error — teste de contrato em runtime
  assert.throws(() => createCalculatorApp({}), TypeError);
  // @ts-expect-error — teste de contrato em runtime
  assert.throws(() => createCalculatorApp({ write: () => {} , handleExpression: 'nope' }), TypeError);
});
