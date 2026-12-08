import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { Writable } from 'node:stream';
import test from 'node:test';

import { SUPPORTED_OPERATOR_SYMBOLS } from '../src/catalog.js';
import { createCalculatorSession } from '../src/session.js';
import {
  FAREWELL_MESSAGE,
  FORMAT_MESSAGE,
  isExitCommand,
  parseSubmission,
  respondTo,
  runRepl,
} from '../src/repl.js';

const SUPPORTED_LIST = SUPPORTED_OPERATOR_SYMBOLS.join(', ');

/** @param {string[]} lines */
function fakeInput(lines) {
  return Readable.from(lines.map((line) => `${line}\n`));
}

function collectingOutput() {
  const chunks = [];
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      chunks.push(String(chunk));
      callback();
    },
  });

  return {
    stream,
    text: () => chunks.join(''),
  };
}

test('parseSubmission divide a linha em operandos e operador', () => {
  assert.deepEqual(parseSubmission('2 + 3'), { left: '2', operator: '+', right: '3' });
  assert.deepEqual(parseSubmission('  -3.5   / 2 '), {
    left: '-3.5',
    operator: '/',
    right: '2',
  });
  assert.deepEqual(parseSubmission(''), { left: undefined, operator: undefined, right: undefined });
  assert.deepEqual(parseSubmission('2 +'), { left: '2', operator: '+', right: undefined });
  assert.deepEqual(parseSubmission('2 + + 3'), { formatError: FORMAT_MESSAGE });
});

test('isExitCommand reconhece comandos de saída', () => {
  for (const command of ['sair', ' SAIR ', 'exit', 'quit']) {
    assert.equal(isExitCommand(command), true);
  }
  assert.equal(isExitCommand('2 + 3'), false);
});

test('respondTo apresenta mensagem de operador inválido com a lista do catálogo', () => {
  const response = respondTo('5 % 3');
  assert.match(response, /ERRO: Operador "%" inválido/);
  assert.ok(response.includes(SUPPORTED_LIST));
  assert.doesNotMatch(response, /stack/i);
});

test('respondTo apresenta mensagem de operador obrigatório quando o operador está vazio', () => {
  const session = createCalculatorSession();
  const response = respondTo('5', session);
  // Falta o operador e o segundo valor: o primeiro campo em falta é reportado.
  assert.match(response, /ERRO: /);
  assert.match(response, /obrigatório/i);

  const emptyOperator = respondTo('5   3', session);
  assert.match(emptyOperator, /ERRO: /);
  assert.ok(emptyOperator.includes(SUPPORTED_LIST));
});

test('respondTo calcula operações válidas como antes', () => {
  assert.equal(respondTo('2 + 3'), '2 + 3 = 5');
  assert.equal(respondTo('7 - 10'), '7 - 10 = -3');
  assert.equal(respondTo('6 * 7'), '6 * 7 = 42');
  assert.equal(respondTo('7 / 2'), '7 / 2 = 3.5');
});

test('a sessão interativa continua após erros e executa o cálculo válido seguinte', async () => {
  const output = collectingOutput();

  const stats = await runRepl({
    input: fakeInput(['abc + 1', '5 % 3', '8 / 0', '8 / 2', 'sair', '2 + 2']),
    output: output.stream,
  });

  const text = output.text();

  assert.match(text, /deve ser numérico/i);
  assert.match(text, /Operador "%" inválido/);
  assert.match(text, /não é possível dividir por zero/i);
  assert.match(text, /8 \/ 2 = 4/);
  assert.ok(text.includes(FAREWELL_MESSAGE));
  assert.doesNotMatch(text, /stack/i);
  assert.doesNotMatch(text, /(TypeError|ReferenceError|ValidationError)/);
  // A linha após "sair" não é processada.
  assert.doesNotMatch(text, /2 \+ 2 = 4/);

  assert.equal(stats.submissions, 4);
  assert.equal(stats.errors, 3);
});

test('a sessão interativa termina sem erros quando a entrada fecha', async () => {
  const output = collectingOutput();

  const stats = await runRepl({ input: fakeInput(['1 + 1']), output: output.stream });

  assert.equal(stats.submissions, 1);
  assert.equal(stats.errors, 0);
  assert.match(output.text(), /1 \+ 1 = 2/);
});
