import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ErrorCode } from '../src/domain/errors.js';
import {
  KNOWN_OPERATORS,
  add,
  divide,
  evaluate,
  multiply,
  subtract,
} from '../src/domain/operations.js';

/** Assserta que o resultado é um sucesso e devolve o valor. */
function valueOf(result) {
  assert.equal(result.ok, true, `esperava sucesso, obtive erro ${result.error?.code}`);
  return result.value;
}

/** Assserta que o resultado é um erro de domínio e devolve o código. */
function errorCodeOf(result) {
  assert.equal(result.ok, false, 'esperava erro de domínio, obtive um valor');
  assert.equal('value' in result, false, 'um erro não pode transportar valor calculado');
  assert.ok(result.error, 'o erro deve ser transportado');
  return result.error.code;
}

describe('operações: adição', () => {
  it('soma inteiros positivos (AC "2 + 3" -> "5")', () => {
    assert.equal(valueOf(add(2, 3)), 5);
  });

  it('soma com resultado negativo e operando negativo', () => {
    assert.equal(valueOf(add(-5, 2)), -3);
    assert.equal(valueOf(add(-5, -2)), -7);
  });

  it('soma decimais sem perder casas', () => {
    assert.equal(valueOf(add(1.5, 2.25)), 3.75);
  });
});

describe('operações: subtração', () => {
  it('subtrai inteiros (AC "10 - 4" -> "6")', () => {
    assert.equal(valueOf(subtract(10, 4)), 6);
  });

  it('subtrai decimais', () => {
    assert.equal(valueOf(subtract(7.5, 2.5)), 5);
    assert.equal(valueOf(subtract(1.25, 0.5)), 0.75);
  });

  it('subtrai negativos', () => {
    assert.equal(valueOf(subtract(-5, -2)), -3);
    assert.equal(valueOf(subtract(3, 10)), -7);
  });
});

describe('operações: multiplicação', () => {
  it('multiplica inteiros (AC "6 * 7" -> "42")', () => {
    assert.equal(valueOf(multiply(6, 7)), 42);
  });

  it('multiplica negativos (sinal correto)', () => {
    assert.equal(valueOf(multiply(-6, 7)), -42);
    assert.equal(valueOf(multiply(-6, -7)), 42);
  });

  it('multiplica decimais', () => {
    assert.ok(Math.abs(valueOf(multiply(1.5, 2.5)) - 3.75) < Number.EPSILON);
  });

  it('multiplicação por zero devolve zero (não é erro)', () => {
    assert.equal(valueOf(multiply(9, 0)), 0);
  });
});

describe('operações: divisão', () => {
  it('divide inteiros (AC "9 / 3" -> "3")', () => {
    assert.equal(valueOf(divide(9, 3)), 3);
  });

  it('divide decimais (AC "7.5 / 2" -> "3.75", sem arredondar para inteiro)', () => {
    const result = valueOf(divide(7.5, 2));
    assert.equal(result, 3.75);
    assert.notEqual(result, 3, 'não pode haver arredondamento silencioso para inteiro');
  });

  it('divide negativos', () => {
    assert.equal(valueOf(divide(-9, 3)), -3);
    assert.equal(valueOf(divide(9, -3)), -3);
    assert.equal(valueOf(divide(-9, -3)), 3);
  });

  it('divisão por zero devolve erro de domínio, não um valor', () => {
    const result = divide(5, 0);
    assert.equal(errorCodeOf(result), ErrorCode.DIVISION_BY_ZERO);
    assert.equal(result.ok, false);
  });

  it('divisão por zero com zero no numerador também é erro', () => {
    assert.equal(errorCodeOf(divide(0, 0)), ErrorCode.DIVISION_BY_ZERO);
  });

  it('divisão por zero negativo (-0) também é erro', () => {
    assert.equal(errorCodeOf(divide(5, -0)), ErrorCode.DIVISION_BY_ZERO);
  });
});

describe('operações: validação de operandos', () => {
  it('rejeita operandos não numéricos', () => {
    assert.equal(errorCodeOf(add('2', 3)), ErrorCode.NOT_A_NUMBER);
    assert.equal(errorCodeOf(divide(1, Number.NaN)), ErrorCode.NOT_A_NUMBER);
    assert.equal(errorCodeOf(multiply(Number.POSITIVE_INFINITY, 2)), ErrorCode.NOT_A_NUMBER);
  });

  it('sinaliza resultados não representáveis em vez de devolver Infinity', () => {
    assert.equal(
      errorCodeOf(multiply(Number.MAX_VALUE, 10)),
      ErrorCode.RESULT_NOT_FINITE,
    );
  });
});

describe('evaluate: despacho por operador', () => {
  it('cobre as quatro operações do contrato', () => {
    assert.deepEqual([...KNOWN_OPERATORS], ['+', '-', '*', '/']);
    assert.equal(valueOf(evaluate({ leftOperand: 2, operator: '+', rightOperand: 3 })), 5);
    assert.equal(valueOf(evaluate({ leftOperand: 10, operator: '-', rightOperand: 4 })), 6);
    assert.equal(valueOf(evaluate({ leftOperand: 6, operator: '*', rightOperand: 7 })), 42);
    assert.equal(valueOf(evaluate({ leftOperand: 9, operator: '/', rightOperand: 3 })), 3);
  });

  it('propaga o erro de divisão por zero', () => {
    assert.equal(
      errorCodeOf(evaluate({ leftOperand: 5, operator: '/', rightOperand: 0 })),
      ErrorCode.DIVISION_BY_ZERO,
    );
  });

  it('rejeita operador desconhecido', () => {
    assert.equal(
      errorCodeOf(evaluate({ leftOperand: 5, operator: '^', rightOperand: 2 })),
      ErrorCode.UNKNOWN_OPERATOR,
    );
  });
});
