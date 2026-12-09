import assert from 'node:assert/strict';
import test, { describe } from 'node:test';

import { InvalidExpressionError } from '../src/errors.js';
import { formatNumber } from '../src/format.js';
import { EXPRESSION_FORMAT, parseExpression } from '../src/parser.js';

describe('parser de expressões', () => {
  test('interpreta número operador número', () => {
    assert.deepEqual(parseExpression('2 + 3'), { left: 2, operator: '+', right: 3 });
    assert.deepEqual(parseExpression('10 - 4'), { left: 10, operator: '-', right: 4 });
    assert.deepEqual(parseExpression('6 * 7'), { left: 6, operator: '*', right: 7 });
    assert.deepEqual(parseExpression('9 / 3'), { left: 9, operator: '/', right: 3 });
  });

  test('aceita decimais', () => {
    assert.deepEqual(parseExpression('7.5 / 2'), { left: 7.5, operator: '/', right: 2 });
  });

  test('aceita operandos negativos', () => {
    assert.deepEqual(parseExpression('-5 + 2'), { left: -5, operator: '+', right: 2 });
    assert.deepEqual(parseExpression('5 - -2'), { left: 5, operator: '-', right: -2 });
  });

  test('ignora espaços em excesso', () => {
    assert.deepEqual(parseExpression('  2   +   3  '), { left: 2, operator: '+', right: 3 });
    assert.deepEqual(parseExpression('2+3'), { left: 2, operator: '+', right: 3 });
  });

  test('rejeita texto não numérico', () => {
    assert.throws(() => parseExpression('abc + 2'), InvalidExpressionError);
  });

  test('rejeita operador desconhecido', () => {
    assert.throws(() => parseExpression('5 ^ 2'), InvalidExpressionError);
    assert.throws(() => parseExpression('5 % 2'), InvalidExpressionError);
  });

  test('rejeita operandos em falta', () => {
    assert.throws(() => parseExpression('5 +'), InvalidExpressionError);
    assert.throws(() => parseExpression('+ 5'), InvalidExpressionError);
    assert.throws(() => parseExpression('5 5'), InvalidExpressionError);
  });

  test('rejeita números malformados', () => {
    assert.throws(() => parseExpression('1.2.3 + 2'), InvalidExpressionError);
    assert.throws(() => parseExpression('--5 + 2'), InvalidExpressionError);
  });

  test('rejeita entrada vazia', () => {
    assert.throws(() => parseExpression(''), InvalidExpressionError);
    assert.throws(() => parseExpression('   '), InvalidExpressionError);
  });

  test('mensagem de erro indica o formato esperado', () => {
    assert.throws(
      () => parseExpression('abc + 2'),
      (error) => error instanceof InvalidExpressionError && error.message.includes(EXPRESSION_FORMAT),
    );
  });
});

describe('formatação de resultados', () => {
  test('inteiros sem casas decimais', () => {
    assert.equal(formatNumber(5), '5');
    assert.equal(formatNumber(-3), '-3');
    assert.equal(formatNumber(42), '42');
  });

  test('decimais preservados com ponto como separador', () => {
    assert.equal(formatNumber(3.75), '3.75');
  });

  test('normaliza artefactos de vírgula flutuante', () => {
    assert.equal(formatNumber(0.1 + 0.2), '0.3');
  });

  test('rejeita valores não finitos', () => {
    assert.throws(() => formatNumber(Number.POSITIVE_INFINITY), RangeError);
    assert.throws(() => formatNumber(Number.NaN), RangeError);
  });
});
