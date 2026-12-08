import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DomainError,
  OPERATION_NAMES,
  calculate,
  formatNumber,
} from '../src/domain/calculator.js';

describe('domínio: operações', () => {
  it('expõe as quatro operações suportadas', () => {
    assert.deepEqual([...OPERATION_NAMES].sort(), [
      'divisao',
      'multiplicacao',
      'soma',
      'subtracao',
    ]);
  });

  it('resolve operações válidas', () => {
    assert.equal(calculate('soma', [2, 3]), 5);
    assert.equal(calculate('subtracao', [2, 3]), -1);
    assert.equal(calculate('multiplicacao', [4, 5]), 20);
    assert.equal(calculate('divisao', [9, 3]), 3);
    assert.equal(calculate('soma', [-2.5, 1]), -1.5);
  });

  it('rejeita divisão por zero como erro de domínio', () => {
    assert.throws(
      () => calculate('divisao', [1, 0]),
      (error) =>
        error instanceof DomainError &&
        error.code === 'DIVISION_BY_ZERO' &&
        /divisão por zero/i.test(error.message),
    );
  });

  it('rejeita operação desconhecida', () => {
    assert.throws(
      () => calculate('potencia', [2, 3]),
      (error) => error instanceof DomainError && error.code === 'UNKNOWN_OPERATION',
    );
  });

  it('rejeita aridade incorreta', () => {
    assert.throws(
      () => calculate('soma', [1]),
      (error) => error instanceof DomainError && error.code === 'INVALID_ARITY',
    );
  });

  it('rejeita operandos não numéricos ou não finitos', () => {
    for (const operand of ['2', Number.NaN, Number.POSITIVE_INFINITY, null]) {
      assert.throws(
        () => calculate('soma', [operand, 1]),
        (error) => error instanceof DomainError && error.code === 'INVALID_OPERAND',
      );
    }
  });

  it('formata resultados sem ruído de vírgula flutuante', () => {
    assert.equal(formatNumber(0.1 + 0.2), '0.3');
    assert.equal(formatNumber(5), '5');
    assert.equal(formatNumber(-1.5), '-1.5');
  });
});
