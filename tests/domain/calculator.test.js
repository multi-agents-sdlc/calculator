/**
 * Testes unitários do domínio: regras puras, sem terminal nem infraestrutura.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CalculatorError,
  add,
  divide,
  multiply,
  power,
  squareRoot,
  subtract,
} from '../../src/domain/calculator.js';

describe('domínio - operações básicas', () => {
  it('soma, subtrai e multiplica', () => {
    assert.equal(add(2, 3), 5);
    assert.equal(subtract(10, 4), 6);
    assert.equal(multiply(6, 7), 42);
  });

  it('divide valores inteiros e fraccionários', () => {
    assert.equal(divide(10, 2), 5);
    assert.equal(divide(1, 4), 0.25);
  });

  it('calcula potência e raiz quadrada', () => {
    assert.equal(power(2, 10), 1024);
    assert.equal(squareRoot(16), 4);
  });
});

describe('domínio - erros', () => {
  it('rejeita divisão por zero com código estável', () => {
    assert.throws(
      () => divide(1, 0),
      (error) => {
        assert.ok(error instanceof CalculatorError);
        assert.equal(error.code, 'DIVISION_BY_ZERO');
        assert.equal(error.message, 'Não é possível dividir por zero.');
        return true;
      },
    );
  });

  it('rejeita raiz quadrada de número negativo', () => {
    assert.throws(
      () => squareRoot(-1),
      (error) => {
        assert.ok(error instanceof CalculatorError);
        assert.equal(error.code, 'NEGATIVE_SQUARE_ROOT');
        return true;
      },
    );
  });

  it('rejeita resultados não finitos', () => {
    assert.throws(
      () => power(Number.MAX_VALUE, 2),
      (error) => {
        assert.ok(error instanceof CalculatorError);
        assert.equal(error.code, 'RESULT_NOT_FINITE');
        return true;
      },
    );
  });
});
