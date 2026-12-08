import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPPORTED_OPERATOR_SYMBOLS } from '../src/catalog.js';
import { ERROR_CODES, UNEXPECTED_ERROR_MESSAGE } from '../src/errors.js';
import { createCalculatorSession } from '../src/session.js';

const SUPPORTED_LIST = SUPPORTED_OPERATOR_SYMBOLS.join(', ');

function assertNoInternalDetails(message) {
  assert.doesNotMatch(message, /stack/i);
  assert.doesNotMatch(message, /(TypeError|ReferenceError|ValidationError)/);
  assert.doesNotMatch(message, /undefined|null|NaN/);
}

test('texto não numérico num operando é comunicado e a sessão mantém-se utilizável', () => {
  const session = createCalculatorSession();

  const first = session.submit({ left: 'abc', operator: '+', right: '2' });
  assert.equal(first.ok, false);
  assert.equal(first.code, ERROR_CODES.OPERAND_NOT_NUMERIC);
  assert.match(first.message, /deve ser numérico/i);
  assertNoInternalDetails(first.message);

  const second = session.submit({ left: '4', operator: '+', right: '2' });
  assert.equal(second.ok, true);
  assert.equal(second.value, 6);
  assert.equal(second.display, '6');
});

test('operador "%" inválido lista os operadores do catálogo e permite nova tentativa', () => {
  const session = createCalculatorSession();

  const invalid = session.submit({ left: '5', operator: '%', right: '3' });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.code, ERROR_CODES.OPERATOR_INVALID);
  assert.match(invalid.message, /Operador "%" inválido/);
  assert.ok(invalid.message.includes(SUPPORTED_LIST));
  assertNoInternalDetails(invalid.message);

  const valid = session.submit({ left: '5', operator: '*', right: '3' });
  assert.equal(valid.ok, true);
  assert.equal(valid.display, '15');
});

test('operador vazio pede operador obrigatório e não executa cálculo', () => {
  const session = createCalculatorSession();
  let calls = 0;

  const countingSession = createCalculatorSession({
    calculator: (left, operator, right) => {
      calls += 1;
      return left + right;
    },
  });

  const result = countingSession.submit({ left: '5', operator: '', right: '3' });
  assert.equal(result.ok, false);
  assert.equal(result.code, ERROR_CODES.OPERATOR_REQUIRED);
  assert.match(result.message, /obrigatório/i);
  assert.ok(result.message.includes(SUPPORTED_LIST));
  assert.equal(calls, 0, 'o cálculo não deve ser executado');

  assert.equal(session.submit({ left: '5', operator: '   ', right: '3' }).ok, false);
});

test('divisão por zero é comunicada sem exceção não tratada e permite nova tentativa', () => {
  const session = createCalculatorSession();

  const division = session.submit({ left: '8', operator: '/', right: '0' });
  assert.equal(division.ok, false);
  assert.equal(division.code, ERROR_CODES.DIVISION_BY_ZERO);
  assert.match(division.message, /não é possível dividir por zero/i);
  assertNoInternalDetails(division.message);

  const retry = session.submit({ left: '8', operator: '/', right: '2' });
  assert.equal(retry.ok, true);
  assert.equal(retry.display, '4');
});

test('todos os operadores válidos continuam a calcular como antes', () => {
  const session = createCalculatorSession();
  const cases = [
    { operator: '+', left: '2', right: '3', expected: '5' },
    { operator: '-', left: '2', right: '3', expected: '-1' },
    { operator: '*', left: '2', right: '3', expected: '6' },
    { operator: '/', left: '3', right: '2', expected: '1.5' },
  ];

  for (const { operator, left, right, expected } of cases) {
    const result = session.submit({ left, operator, right });
    assert.equal(result.ok, true, `operador ${operator} devia ser aceite`);
    assert.equal(result.display, expected);
    assert.deepEqual(result.input, { left: Number(left), operator, right: Number(right) });
  }
});

test('erro inesperado é convertido em mensagem genérica sem detalhes internos', () => {
  const session = createCalculatorSession({
    calculator: () => {
      throw new TypeError('boom: internal failure at Object.<anonymous> (/srv/app/src/x.js:1:1)');
    },
  });

  const result = session.submit({ left: '1', operator: '+', right: '1' });
  assert.equal(result.ok, false);
  assert.equal(result.code, ERROR_CODES.UNEXPECTED);
  assert.equal(result.message, UNEXPECTED_ERROR_MESSAGE);
  assertNoInternalDetails(result.message);
});

test('submit nunca lança, mesmo com entrada malformada', () => {
  const session = createCalculatorSession();

  for (const input of [undefined, null, {}, { left: {}, operator: {}, right: [] }]) {
    const result = session.submit(input);
    assert.equal(result.ok, false);
    assert.equal(typeof result.message, 'string');
    assert.ok(result.message.length > 0);
  }
});
