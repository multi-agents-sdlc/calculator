import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DivisionByZeroError,
  InvalidOperandError,
  UnknownOperationError,
} from '../src/domain/errors.js';
import {
  OPERATION_IDS,
  Operation,
  assertOperand,
  calculate,
  getOperationDefinition,
} from '../src/domain/operations.js';

describe('domain/operations', () => {
  it('expõe as quatro operações aritméticas', () => {
    assert.deepEqual(OPERATION_IDS, [
      Operation.ADD,
      Operation.SUBTRACT,
      Operation.MULTIPLY,
      Operation.DIVIDE,
    ]);
  });

  it('soma dois números', () => {
    assert.equal(calculate(Operation.ADD, 2, 3), 5);
  });

  it('subtrai dois números', () => {
    assert.equal(calculate(Operation.SUBTRACT, 7, 3), 4);
  });

  describe('multiplicação', () => {
    it('multiplica 4 por 3 e devolve 12', () => {
      assert.equal(calculate(Operation.MULTIPLY, 4, 3), 12);
    });

    it('multiplica números decimais e negativos', () => {
      assert.equal(calculate(Operation.MULTIPLY, 1.5, 2), 3);
      assert.equal(calculate(Operation.MULTIPLY, -4, 3), -12);
      assert.equal(calculate(Operation.MULTIPLY, 0, 9), 0);
    });
  });

  describe('divisão', () => {
    it('divide 8 por 2 e devolve 4', () => {
      assert.equal(calculate(Operation.DIVIDE, 8, 2), 4);
    });

    it('divide devolvendo resultado decimal', () => {
      assert.equal(calculate(Operation.DIVIDE, 1, 4), 0.25);
    });

    it('rejeita divisor zero com erro de domínio recuperável', () => {
      assert.throws(
        () => calculate(Operation.DIVIDE, 8, 0),
        (error) => {
          assert.ok(error instanceof DivisionByZeroError);
          assert.equal(error.code, 'DIVISION_BY_ZERO');
          assert.match(error.message, /zero/i);
          return true;
        },
      );
    });

    it('rejeita divisor -0', () => {
      assert.throws(() => calculate(Operation.DIVIDE, 8, -0), DivisionByZeroError);
    });
  });

  it('rejeita operandos não numéricos ou não finitos', () => {
    for (const invalid of [Number.NaN, Number.POSITIVE_INFINITY, '4', null, undefined]) {
      assert.throws(() => calculate(Operation.MULTIPLY, invalid, 2), InvalidOperandError);
    }
    assert.throws(() => calculate(Operation.MULTIPLY, 2, Number.NaN), InvalidOperandError);
    assert.equal(assertOperand(5, 1), 5);
  });

  it('rejeita operações desconhecidas', () => {
    assert.throws(() => calculate('potencia', 2, 3), UnknownOperationError);
    assert.throws(() => getOperationDefinition('toString'), UnknownOperationError);
  });
});
