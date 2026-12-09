import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { evaluate, parseNumber } from '../src/app/calculatorService.js';
import { formatNumber } from '../src/app/format.js';
import { Operation } from '../src/domain/operations.js';

describe('app/calculatorService - parseNumber', () => {
  it('aceita inteiros, decimais e expoentes', () => {
    assert.equal(parseNumber('4'), 4);
    assert.equal(parseNumber('  -2.5  '), -2.5);
    assert.equal(parseNumber('1e3'), 1000);
    assert.equal(parseNumber('.5'), 0.5);
  });

  it('rejeita entradas não numéricas sem lançar erro', () => {
    for (const raw of ['', '   ', 'abc', '12abc', '1,5', 'Infinity', 'NaN', null, undefined, 42]) {
      assert.equal(parseNumber(raw), null, `esperava null para ${String(raw)}`);
    }
  });
});

describe('app/calculatorService - evaluate', () => {
  it('multiplicação 4 e 3 devolve 12', () => {
    assert.deepEqual(evaluate(Operation.MULTIPLY, '4', '3'), { ok: true, result: 12 });
  });

  it('divisão 8 e 2 devolve 4', () => {
    assert.deepEqual(evaluate(Operation.DIVIDE, '8', '2'), { ok: true, result: 4 });
  });

  it('divisão por zero devolve erro recuperável com mensagem clara', () => {
    const outcome = evaluate(Operation.DIVIDE, '8', '0');

    assert.equal(outcome.ok, false);
    assert.equal(outcome.code, 'DIVISION_BY_ZERO');
    assert.match(outcome.message, /não é possível dividir por zero/i);
  });

  it('devolve erro compreensível para operando inválido', () => {
    const outcome = evaluate(Operation.MULTIPLY, 'abc', '3');

    assert.equal(outcome.ok, false);
    assert.equal(outcome.code, 'INVALID_OPERAND');
    assert.match(outcome.message, /"abc"/);
    assert.match(outcome.message, /não é um número válido/);
  });

  it('identifica o segundo operando inválido', () => {
    const outcome = evaluate(Operation.DIVIDE, '8', 'x');

    assert.equal(outcome.ok, false);
    assert.equal(outcome.code, 'INVALID_OPERAND');
    assert.match(outcome.message, /"x"/);
  });

  it('não lança para operação desconhecida', () => {
    const outcome = evaluate('potencia', '2', '3');

    assert.equal(outcome.ok, false);
    assert.equal(outcome.code, 'UNKNOWN_OPERATION');
  });
});

describe('app/format - formatNumber', () => {
  it('apresenta inteiros sem casas decimais', () => {
    assert.equal(formatNumber(12), '12');
    assert.equal(formatNumber(-4), '-4');
    assert.equal(formatNumber(-0), '0');
  });

  it('remove ruído de vírgula flutuante', () => {
    assert.equal(formatNumber(0.1 + 0.2), '0.3');
    assert.equal(formatNumber(1 / 3), '0.333333333333');
  });
});
