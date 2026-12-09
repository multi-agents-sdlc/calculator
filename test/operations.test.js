import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DivisionByZeroError,
  OPERATIONS,
  add,
  applyOperation,
  divide,
  multiply,
  subtract,
} from '../src/operations.js';

describe('adição', () => {
  it('soma dois números positivos', () => {
    assert.equal(add(2, 3), 5);
  });

  it('soma com zero', () => {
    assert.equal(add(0, 0), 0);
    assert.equal(add(7, 0), 7);
    assert.equal(add(0, -4), -4);
  });

  it('soma valores negativos', () => {
    assert.equal(add(-5, 3), -2);
    assert.equal(add(-5, -3), -8);
    assert.equal(add(-0.5, -0.25), -0.75);
  });

  it('não deixa ruído de vírgula flutuante', () => {
    assert.equal(add(0.1, 0.2), 0.3);
  });
});

describe('subtração', () => {
  it('subtrai dois números positivos', () => {
    assert.equal(subtract(7, 2), 5);
  });

  it('subtrai com zero', () => {
    assert.equal(subtract(0, 0), 0);
    assert.equal(subtract(4, 0), 4);
    assert.equal(subtract(0, 4), -4);
  });

  it('subtrai valores negativos', () => {
    assert.equal(subtract(-1, -4), 3);
    assert.equal(subtract(-1, 4), -5);
    assert.equal(subtract(4, -1), 5);
  });

  it('normaliza resultados negativos a zero', () => {
    assert.equal(subtract(2, 2), 0);
    assert.ok(Object.is(subtract(0, 0), 0));
  });
});

describe('multiplicação e divisão', () => {
  it('multiplica', () => {
    assert.equal(multiply(2, 3), 6);
    assert.equal(multiply(-2, 3), -6);
    assert.equal(multiply(0, 9), 0);
  });

  it('divide', () => {
    assert.equal(divide(6, 3), 2);
    assert.equal(divide(-6, 3), -2);
  });

  it('rejeita divisão por zero com erro de domínio', () => {
    assert.throws(() => divide(1, 0), DivisionByZeroError);
  });
});

describe('validação de operandos', () => {
  it('rejeita valores não numéricos ou não finitos', () => {
    assert.throws(() => add('2', 3), TypeError);
    assert.throws(() => subtract(Number.NaN, 1), TypeError);
    assert.throws(() => multiply(1, Number.POSITIVE_INFINITY), TypeError);
  });

  it('despacha a operação pedida e rejeita operações desconhecidas', () => {
    assert.equal(applyOperation(OPERATIONS.ADDITION, 2, 3), 5);
    assert.equal(applyOperation(OPERATIONS.SUBTRACTION, 7, 2), 5);
    assert.equal(applyOperation(OPERATIONS.MULTIPLICATION, 7, 2), 14);
    assert.equal(applyOperation(OPERATIONS.DIVISION, 8, 2), 4);
    assert.throws(() => applyOperation('potencia', 2, 3), RangeError);
  });
});
