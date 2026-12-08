import test from 'node:test';
import assert from 'node:assert/strict';

import { ERROR_CATALOG, ERROR_CODES } from '../src/errorCatalog.js';
import { calculate, validateOperand, validateOperator } from '../src/calculator.js';
import { assertFriendlyMessage, withoutThrowing } from './support/friendlyMessage.js';

function assertFailure(outcome, expectedCode) {
  assert.equal(outcome.ok, false, `esperava falha ${expectedCode}, recebi ${JSON.stringify(outcome)}`);
  assert.equal(outcome.error.code, expectedCode);
  assert.equal(outcome.error.message, ERROR_CATALOG[expectedCode], 'a mensagem deve vir do catálogo');
  assertFriendlyMessage(outcome.error.message, { label: `mensagem de ${expectedCode}` });
}

function assertSuccess(outcome, expectedValue) {
  assert.equal(outcome.ok, true, `esperava sucesso, recebi ${JSON.stringify(outcome)}`);
  if (expectedValue !== undefined) {
    assert.equal(outcome.value, expectedValue);
  }
}

// --- Validação de operandos -------------------------------------------------

test('operando com texto não numérico devolve erro amigável e não lança', () => {
  for (const raw of ['abc', '12abc', '1.2.3', 'dez', 'olá', 'NaN', 'Infinity', '--5']) {
    const outcome = withoutThrowing(() => validateOperand(raw), `validateOperand(${JSON.stringify(raw)})`);
    assertFailure(outcome, ERROR_CODES.VALOR_NAO_NUMERICO);
  }
});

test('operando vazio ou ausente devolve erro de campo obrigatório e não lança', () => {
  for (const raw of ['', '   ', '\t', null, undefined]) {
    const outcome = withoutThrowing(() => validateOperand(raw), `validateOperand(${JSON.stringify(raw)})`);
    assertFailure(outcome, ERROR_CODES.OPERANDO_VAZIO);
  }
});

test('operando com tipo inesperado é rejeitado sem lançar', () => {
  for (const raw of [true, {}, [], () => 1, { value: '2' }, NaN, Infinity]) {
    const outcome = withoutThrowing(() => validateOperand(raw), 'validateOperand(tipo inesperado)');
    assertFailure(outcome, ERROR_CODES.VALOR_NAO_NUMERICO);
  }
});

test('operandos numéricos válidos: inteiros, negativos, decimais e zero', () => {
  const valid = [
    ['0', 0],
    ['7', 7],
    ['-5', -5],
    ['+5', 5],
    ['3.5', 3.5],
    ['1,5', 1.5],
    ['-2.25', -2.25],
    ['.5', 0.5],
    ['1e3', 1000],
    [42, 42],
    [-0.75, -0.75],
  ];

  for (const [raw, expected] of valid) {
    const outcome = withoutThrowing(() => validateOperand(raw), `validateOperand(${JSON.stringify(raw)})`);
    assertSuccess(outcome, expected);
  }
});

// --- Validação de operador --------------------------------------------------

test('operador inexistente devolve erro com os operadores suportados', () => {
  for (const raw of ['%', 'abc', '^', '//', '**', 'x', '+/']) {
    const outcome = withoutThrowing(() => validateOperator(raw), `validateOperator(${JSON.stringify(raw)})`);
    assertFailure(outcome, ERROR_CODES.OPERADOR_INVALIDO);
    for (const supported of ['+', '-', '*', '/']) {
      assert.ok(outcome.error.message.includes(supported), 'a mensagem deve listar os operadores suportados');
    }
  }
});

test('operador vazio ou ausente devolve erro sem stack trace', () => {
  for (const raw of ['', '   ', null, undefined]) {
    const outcome = withoutThrowing(() => validateOperator(raw), `validateOperator(${JSON.stringify(raw)})`);
    assertFailure(outcome, ERROR_CODES.OPERADOR_VAZIO);
  }
});

test('operador com tipo inesperado é rejeitado sem lançar', () => {
  for (const raw of [1, {}, [], true]) {
    const outcome = withoutThrowing(() => validateOperator(raw), 'validateOperator(tipo inesperado)');
    assertFailure(outcome, ERROR_CODES.OPERADOR_INVALIDO);
  }
});

test('operadores suportados são aceites, inclusive com espaços à volta', () => {
  for (const raw of ['+', '-', '*', '/', ' + ', ' / ']) {
    const outcome = withoutThrowing(() => validateOperator(raw), 'validateOperator(válido)');
    assertSuccess(outcome, raw.trim());
  }
});

// --- Divisão por zero -------------------------------------------------------

test('divisão por zero devolve mensagem amigável e não propaga exceção', () => {
  for (const right of ['0', '0.0', '0,0', '-0', 0]) {
    const outcome = withoutThrowing(() => calculate('10', '/', right), `calculate(10 / ${JSON.stringify(right)})`);
    assertFailure(outcome, ERROR_CODES.DIVISAO_POR_ZERO);
  }
});

test('divisão por zero só se aplica à divisão (0 é operando válido nas restantes)', () => {
  assertSuccess(withoutThrowing(() => calculate('5', '+', '0'), 'soma com zero'), 5);
  assertSuccess(withoutThrowing(() => calculate('5', '-', '0'), 'subtracção com zero'), 5);
  assertSuccess(withoutThrowing(() => calculate('5', '*', '0'), 'multiplicação com zero'), 0);
  assertSuccess(withoutThrowing(() => calculate('0', '/', '5'), 'zero no dividendo'), 0);
});

// --- Operações válidas (sem regressões) -------------------------------------

test('operações válidas devolvem os resultados esperados', () => {
  const cases = [
    ['2', '+', '3', 5],
    ['10', '-', '4', 6],
    ['6', '*', '7', 42],
    ['9', '/', '3', 3],
    ['-5', '+', '3', -2],
    ['-2.5', '*', '2', -5],
    ['1.5', '+', '2.5', 4],
    ['1,5', '+', '2', 3.5],
    ['7', '/', '2', 3.5],
    [8, '/', 4, 2],
  ];

  for (const [left, operator, right, expected] of cases) {
    const outcome = withoutThrowing(
      () => calculate(left, operator, right),
      `calculate(${left} ${operator} ${right})`,
    );
    assertSuccess(outcome, expected);
  }
});

test('cálculo com entrada inválida não lança exceção (guarda de regressão)', () => {
  const invalidInputs = [
    ['abc', '+', '1'],
    ['1', '+', 'abc'],
    ['', '+', '1'],
    ['1', '+', ''],
    ['1', '%', '1'],
    ['1', 'abc', '1'],
    ['1', '', '1'],
    ['1', '/', '0'],
  ];

  for (const [left, operator, right] of invalidInputs) {
    const outcome = withoutThrowing(
      () => calculate(left, operator, right),
      `calculate(${JSON.stringify(left)} ${JSON.stringify(operator)} ${JSON.stringify(right)})`,
    );
    assert.equal(outcome.ok, false, 'entrada inválida deve devolver falha, não resultado');
    assertFriendlyMessage(outcome.error.message);
  }
});

test('validação reporta o primeiro problema pela ordem dos campos', () => {
  assertFailure(calculate('abc', '%', '1'), ERROR_CODES.VALOR_NAO_NUMERICO);
  assertFailure(calculate('1', '%', 'abc'), ERROR_CODES.OPERADOR_INVALIDO);
});

test('resultado não representável devolve erro amigável em vez de Infinity', () => {
  const outcome = withoutThrowing(() => calculate('1e308', '*', '1e308'), 'overflow');
  assertFailure(outcome, ERROR_CODES.RESULTADO_INVALIDO);
});
