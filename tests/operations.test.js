import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CalculatorError,
  ERROR_CODES,
  calculate,
  calculateSafely,
} from '../src/index.js';

test('adição de inteiros apresenta o resultado como inteiro', () => {
  const result = calculate('2', '+', '3');

  assert.equal(result.display, '5');
  assert.equal(result.canonical, '5');
  assert.equal(result.value, 5);
  assert.equal(result.isInteger, true);
});

test('adição de decimais com vírgula devolve 3,75', () => {
  const result = calculate('1,5', '+', '2,25');

  assert.equal(result.display, '3,75');
  assert.equal(result.canonical, '3.75');
  assert.equal(result.value, 3.75);
  assert.equal(result.isInteger, false);
});

test('0,1 + 0,2 é 0,3 sem artefacto de vírgula flutuante', () => {
  const result = calculate('0,1', '+', '0,2');

  assert.equal(result.display, '0,3');
  assert.equal(result.canonical, '0.3');
  assert.equal(result.value, 0.3);
});

test('subtração preserva o sinal negativo', () => {
  const result = calculate(3, '-', 5);

  assert.equal(result.display, '-2');
  assert.equal(result.canonical, '-2');
  assert.equal(result.value, -2);
  assert.equal(result.isInteger, true);
});

test('subtração de decimais iguais não deixa parte decimal residual', () => {
  assert.equal(calculate('10,5', '-', '0,5').display, '10');
  assert.equal(calculate('0,3', '-', '0,3').display, '0');
});

test('multiplicação de inteiros devolve 12', () => {
  assert.equal(calculate('4', '*', '3').display, '12');
});

test('0,1 × 0,2 é 0,02 sem erro de representação', () => {
  const result = calculate('0,1', '×', '0,2');

  assert.equal(result.display, '0,02');
  assert.equal(result.canonical, '0.02');
});

test('divisão não exata devolve 2,5', () => {
  const result = calculate('10', '/', '4');

  assert.equal(result.display, '2,5');
  assert.equal(result.value, 2.5);
});

test('divisão exata apresenta o resultado como inteiro', () => {
  const result = calculate('10', '÷', '2');

  assert.equal(result.display, '5');
  assert.equal(result.isInteger, true);
});

test('divisão por zero devolve erro explícito e nenhum resultado', () => {
  assert.throws(
    () => calculate('10', '/', '0'),
    (error) => {
      assert.ok(error instanceof CalculatorError);
      assert.equal(error.code, ERROR_CODES.DIVISION_BY_ZERO);
      assert.match(error.message, /divisão por zero/i);
      return true;
    },
  );

  const safe = calculateSafely('10', '/', '0,0');
  assert.equal(safe.ok, false);
  assert.equal(safe.error.code, ERROR_CODES.DIVISION_BY_ZERO);
  assert.equal('result' in safe, false);
});

test('zero respeita a identidade aritmética', () => {
  assert.equal(calculate('0', '+', '7').display, '7');
  assert.equal(calculate('7', '+', '0').display, '7');
  assert.equal(calculate('7', '-', '0').display, '7');
  assert.equal(calculate('0', '-', '7').display, '-7');
  assert.equal(calculate('0', '*', '7').display, '0');
  assert.equal(calculate('-7', '*', '0').display, '0');
});

test('operandos inválidos devolvem erro de validação identificável', () => {
  const invalidOperands = ['', '   ', 'abc', '1.2.3', '12,', ',', '--3', null, undefined, {}, [], Number.NaN, Number.POSITIVE_INFINITY];

  for (const operand of invalidOperands) {
    assert.throws(
      () => calculate(operand, '+', '1'),
      (error) => {
        assert.ok(error instanceof CalculatorError, `esperava CalculatorError para ${String(operand)}`);
        assert.equal(error.code, ERROR_CODES.INVALID_OPERAND);
        return true;
      },
      `deveria rejeitar o operando ${JSON.stringify(operand)}`,
    );
  }
});

test('operandos vazios do lado direito também falham na validação', () => {
  assert.throws(
    () => calculate('1', '+', ''),
    (error) => error instanceof CalculatorError && error.code === ERROR_CODES.INVALID_OPERAND,
  );
});

test('operador desconhecido devolve erro identificável', () => {
  assert.throws(
    () => calculate('1', '%', '2'),
    (error) => error instanceof CalculatorError && error.code === ERROR_CODES.UNSUPPORTED_OPERATOR,
  );
});

test('divisões periódicas são arredondadas a 12 casas decimais', () => {
  assert.equal(calculate('1', '/', '3').canonical, '0.333333333333');
  assert.equal(calculate('2', '/', '3').canonical, '0.666666666667');
});

test('resultado é independente da representação interna dos operandos', () => {
  const fromComma = calculate('0,1', '+', '0,2');
  const fromDot = calculate('0.1', '+', '0.2');
  const fromNumbers = calculate(0.1, '+', 0.2);
  const fromPadded = calculate('0,10', '+', '0,20');

  for (const result of [fromDot, fromNumbers, fromPadded]) {
    assert.equal(result.canonical, fromComma.canonical);
    assert.equal(result.display, fromComma.display);
  }
});

test('separador decimal de apresentação é configurável', () => {
  const result = calculate('1,5', '+', '2,25', { decimalSeparator: '.' });

  assert.equal(result.display, '3.75');
  assert.equal(result.canonical, '3.75');
});

test('opções de precisão são respeitadas', () => {
  assert.equal(calculate('1', '/', '3', { maxDecimalPlaces: 2 }).display, '0,33');
  assert.equal(calculate('1', '/', '3', { maxDecimalPlaces: 0 }).display, '0');
});
