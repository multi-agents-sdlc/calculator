import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CalculationError, Calculator, evaluate } from '../src/calculator.js';
import { HistoryStore, createMemoryStorage } from '../src/history-store.js';

function createHistory(overrides = {}) {
  let counter = 0;
  return new HistoryStore({
    now: () => `2025-01-0${(counter += 1)}T10:00:00.000Z`,
    idFactory: () => `entry-${counter}`,
    ...overrides,
  });
}

describe('evaluate', () => {
  it('respeita a precedência dos operadores', () => {
    assert.equal(evaluate('1+2*3'), 7);
    assert.equal(evaluate('10-4/2'), 8);
  });

  it('resolve parêntesis e sinais unários', () => {
    assert.equal(evaluate('(2+3)*4'), 20);
    assert.equal(evaluate('-(3+1)*2'), -8);
    assert.equal(evaluate('2*-3'), -6);
  });

  it('aceita símbolos de teclado de calculadora', () => {
    assert.equal(evaluate('6 × 7'), 42);
    assert.equal(evaluate('9 ÷ 3'), 3);
    assert.equal(evaluate('5 − 8'), -3);
  });

  it('corrige ruído binário de vírgula flutuante', () => {
    assert.equal(evaluate('0.1+0.2'), 0.3);
  });

  it('rejeita divisão por zero', () => {
    assert.throws(
      () => evaluate('5/0'),
      (error) => error instanceof CalculationError && error.code === 'DIVISION_BY_ZERO',
    );
  });

  it('rejeita expressões vazias, incompletas e símbolos inválidos', () => {
    assert.throws(() => evaluate(''), { name: 'CalculationError', code: 'EMPTY_EXPRESSION' });
    assert.throws(() => evaluate('2+'), { code: 'INVALID_EXPRESSION' });
    assert.throws(() => evaluate('(2+3'), { code: 'INVALID_EXPRESSION' });
    assert.throws(() => evaluate('2&3'), { code: 'INVALID_EXPRESSION' });
    assert.throws(() => evaluate('1.2.3'), { code: 'INVALID_NUMBER' });
  });
});

describe('Calculator', () => {
  it('guarda o cálculo no histórico quando o utilizador calcula', () => {
    const history = createHistory();
    const calculator = new Calculator({ history });

    const outcome = calculator.calculate('  2 + 2  ');

    assert.equal(outcome.result, 4);
    assert.equal(outcome.expression, '2+2');
    assert.equal(history.size, 1);

    const [saved] = history.list();
    assert.equal(saved.expression, '2+2');
    assert.equal(saved.result, 4);
    assert.equal(saved.id, outcome.entry.id);
    assert.equal(calculator.lastEntry.id, saved.id);
  });

  it('acumula cálculos por ordem inversa de criação', () => {
    const calculator = new Calculator({ history: createHistory() });

    calculator.calculate('1+1');
    calculator.calculate('2+2');

    assert.deepEqual(
      calculator.history.list().map((entry) => entry.expression),
      ['2+2', '1+1'],
    );
  });

  it('não guarda cálculos inválidos', () => {
    const calculator = new Calculator({ history: createHistory() });

    assert.throws(() => calculator.calculate('4/0'));
    assert.throws(() => calculator.calculate('abc'));

    assert.equal(calculator.history.size, 0);
    assert.equal(calculator.lastEntry, null);
  });

  it('persiste o histórico no adaptador recebido', () => {
    const storage = createMemoryStorage();
    const first = new Calculator({ history: createHistory({ storage }) });
    first.calculate('7*6');

    const second = new Calculator({ history: createHistory({ storage }) });
    const [entry] = second.history.list();

    assert.equal(entry.expression, '7*6');
    assert.equal(entry.result, 42);
  });
});
