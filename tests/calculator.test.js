import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DivisionByZeroError,
  EXIT_OPTION,
  InvalidInputError,
  OPERATIONS,
  calculate,
  formatResult,
  getOperation,
  parseNumber,
} from '../src/calculator.js';

describe('operações aritméticas', () => {
  it('soma dois números', () => {
    assert.equal(calculate('1', 7, 5), 12);
    assert.equal(calculate('1', -2, 2), 0);
    assert.equal(calculate('1', 0.1, 0.2), 0.30000000000000004);
  });

  it('subtrai dois números', () => {
    assert.equal(calculate('2', 7, 5), 2);
    assert.equal(calculate('2', 5, 7), -2);
  });

  it('multiplica dois números', () => {
    assert.equal(calculate('3', 6, 7), 42);
    assert.equal(calculate('3', -3, 4), -12);
    assert.equal(calculate('3', 2.5, 4), 10);
  });

  it('divide dois números', () => {
    assert.equal(calculate('4', 20, 4), 5);
    assert.equal(calculate('4', 1, 4), 0.25);
  });

  it('expõe exatamente as quatro operações pedidas pelo menu', () => {
    assert.deepEqual(
      Object.values(OPERATIONS).map((operation) => operation.label),
      ['Adição', 'Subtração', 'Multiplicação', 'Divisão'],
    );
    assert.equal(EXIT_OPTION, '5');
  });

  it('formata o resultado com o símbolo da operação', () => {
    assert.equal(formatResult(getOperation('1'), 7, 5), '7 + 5 = 12');
    assert.equal(formatResult(getOperation('4'), 20, 4), '20 ÷ 4 = 5');
  });
});

describe('divisão por zero', () => {
  it('lança DivisionByZeroError em vez de devolver Infinity', () => {
    assert.throws(() => calculate('4', 10, 0), DivisionByZeroError);
    assert.throws(() => calculate('4', 0, 0), DivisionByZeroError);
  });

  it('produz uma mensagem de erro clara', () => {
    assert.throws(
      () => calculate('4', 10, 0),
      /Não é possível dividir por zero/,
    );
  });

  it('não afeta as restantes operações com o divisor zero', () => {
    assert.equal(calculate('1', 10, 0), 10);
    assert.equal(calculate('2', 10, 0), 10);
    assert.equal(calculate('3', 10, 0), 0);
  });
});

describe('validação de opções de menu', () => {
  it('rejeita opções fora do intervalo com mensagem compreensível', () => {
    assert.throws(() => getOperation('9'), InvalidInputError);
    assert.throws(() => getOperation('9'), /Opção inválida: "9"/);
  });

  it('rejeita opção vazia e opção não textual', () => {
    assert.throws(() => getOperation(''), InvalidInputError);
    assert.throws(() => getOperation(undefined), /Opção inválida/);
  });

  it('rejeita a opção de saída como operação aritmética', () => {
    assert.throws(() => getOperation(EXIT_OPTION), InvalidInputError);
  });
});

describe('validação de operandos', () => {
  it('aceita inteiros, negativos e decimais', () => {
    assert.equal(parseNumber('42'), 42);
    assert.equal(parseNumber(' -42 '), -42);
    assert.equal(parseNumber('4.5'), 4.5);
    assert.equal(parseNumber('4,5'), 4.5);
    assert.equal(parseNumber('+7'), 7);
  });

  it('rejeita texto não numérico', () => {
    for (const invalid of ['abc', '12abc', '1.2.3', '--3', '1e3', 'NaN', 'Infinity']) {
      assert.throws(() => parseNumber(invalid), InvalidInputError, `"${invalid}" deveria ser inválido`);
    }
  });

  it('rejeita entrada vazia ou apenas espaços', () => {
    assert.throws(() => parseNumber(''), /entrada vazia/);
    assert.throws(() => parseNumber('   '), /entrada vazia/);
  });

  it('rejeita valores não textuais', () => {
    assert.throws(() => parseNumber(null), InvalidInputError);
    assert.throws(() => parseNumber(undefined), InvalidInputError);
    assert.throws(() => parseNumber(12), InvalidInputError);
  });

  it('identifica o operando inválido na mensagem de erro', () => {
    assert.throws(
      () => parseNumber('abc', 'o segundo operando'),
      /Valor inválido para o segundo operando/,
    );
  });

  it('rejeita operandos não finitos em calculate', () => {
    assert.throws(() => calculate('1', Number.NaN, 1), InvalidInputError);
    assert.throws(() => calculate('1', 1, Number.POSITIVE_INFINITY), InvalidInputError);
  });
});
