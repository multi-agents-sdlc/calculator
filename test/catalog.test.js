import assert from 'node:assert/strict';
import test from 'node:test';

import {
  OPERATORS,
  SUPPORTED_OPERATOR_SYMBOLS,
  findOperator,
  isSupportedOperator,
  operatorInvalidMessage,
  operatorRequiredMessage,
} from '../src/catalog.js';

test('o catálogo define exatamente os operadores suportados (+ - * /)', () => {
  assert.deepEqual(
    OPERATORS.map((operator) => operator.symbol),
    ['+', '-', '*', '/'],
  );
  assert.deepEqual([...SUPPORTED_OPERATOR_SYMBOLS], ['+', '-', '*', '/']);
});

test('o catálogo é imutável (única fonte de verdade)', () => {
  assert.ok(Object.isFrozen(OPERATORS));
  assert.ok(OPERATORS.every((operator) => Object.isFrozen(operator)));
});

test('findOperator devolve a definição do catálogo e null para desconhecidos', () => {
  assert.equal(findOperator('+')?.label, 'soma');
  assert.equal(findOperator('/')?.label, 'divisão');
  assert.equal(findOperator('%'), null);
  assert.equal(findOperator(''), null);
  assert.equal(findOperator('++'), null);
  assert.equal(findOperator(undefined), null);
  assert.equal(findOperator(42), null);
});

test('isSupportedOperator reflete o catálogo', () => {
  for (const symbol of SUPPORTED_OPERATOR_SYMBOLS) {
    assert.equal(isSupportedOperator(symbol), true, `esperava ${symbol} suportado`);
  }
  for (const symbol of ['%', 'x', 'abc', '**', '//', '', ' ']) {
    assert.equal(isSupportedOperator(symbol), false, `esperava ${symbol} rejeitado`);
  }
});

test('as mensagens listam os operadores exatamente como no catálogo', () => {
  const expectedList = SUPPORTED_OPERATOR_SYMBOLS.join(', ');

  assert.ok(operatorRequiredMessage().includes(expectedList));
  assert.ok(operatorInvalidMessage('%').includes(expectedList));
  assert.equal(
    operatorInvalidMessage('%'),
    `Operador "%" inválido. Operadores suportados: ${expectedList}.`,
  );
});
