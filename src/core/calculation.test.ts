import { describe, expect, it } from 'vitest';

import {
  OPERATIONS,
  SUPPORTED_OPERATORS,
  calculate,
  resolveOperator,
  type CalculationFailure,
  type CalculationOutcome,
  type CalculationSuccess,
} from './calculation.js';
import { DECIMAL_PRECISION, MAX_MAGNITUDE } from './decimal.js';

function expectSuccess(outcome: CalculationOutcome): CalculationSuccess {
  if (!outcome.ok) {
    throw new Error(`esperava sucesso, recebi erro ${outcome.error.code}: ${outcome.error.message}`);
  }
  return outcome;
}

function expectFailure(outcome: CalculationOutcome): CalculationFailure {
  if (outcome.ok) {
    throw new Error(`esperava erro, recebi resultado "${outcome.result}"`);
  }
  return outcome;
}

function result(operator: string, operandA: string | number, operandB: string | number): string {
  return expectSuccess(calculate({ operator, operandA, operandB })).result;
}

describe('calculate — as quatro operações do contrato', () => {
  it.each([
    { operator: '+', operandA: '2', operandB: '3', expected: '5' },
    { operator: '-', operandA: '7.5', operandB: '2.5', expected: '5' },
    { operator: '×', operandA: '1.5', operandB: '4', expected: '6' },
    { operator: '÷', operandA: '9', operandB: '2', expected: '4.5' },
  ])('$operandA $operator $operandB = $expected', ({ operator, operandA, operandB, expected }) => {
    expect(result(operator, operandA, operandB)).toBe(expected);
  });

  it('suporta operandos negativos', () => {
    expect(result('+', '-3', '5')).toBe('2');
    expect(result('×', '-2.5', '-4')).toBe('10');
    expect(result('+', '-3', '-5')).toBe('-8');
    expect(result('-', '-3', '5')).toBe('-8');
  });

  it('devolve o operador canónico e os operandos normalizados', () => {
    const outcome = expectSuccess(calculate({ operator: '*', operandA: '04.50', operandB: '2' }));
    expect(outcome.operator).toBe('×');
    expect(outcome.operands).toEqual({ operandA: '4.5', operandB: '2' });
    expect(outcome.result).toBe('9');
    expect(outcome.precision).toBe(DECIMAL_PRECISION);
  });
});

describe('normalização decimal', () => {
  it('elimina artefactos de vírgula flutuante (0.1 + 0.2 = 0.3)', () => {
    const outcome = expectSuccess(calculate({ operator: '+', operandA: '0.1', operandB: '0.2' }));
    expect(outcome.result).toBe('0.3');
    expect(outcome.result).not.toBe('0.30000000000000004');
    expect(outcome.value).toBe(0.3);
  });

  it('elimina artefactos em séries de somas e multiplicações', () => {
    expect(result('+', '0.1', '0.7')).toBe('0.8');
    expect(result('×', '0.1', '3')).toBe('0.3');
    expect(result('-', '0.3', '0.1')).toBe('0.2');
  });

  it('remove casas decimais supérfluas em resultados inteiros', () => {
    expect(result('+', '2.5', '1.5')).toBe('4');
    expect(result('×', '2', '2')).toBe('4');
    expect(result('÷', '8', '2')).toBe('4');
  });

  it('normaliza zero sem sinal negativo', () => {
    expect(result('-', '2.5', '2.5')).toBe('0');
    expect(result('×', '-3', '0')).toBe('0');
  });

  it('aceita ponto e vírgula como separador decimal na entrada', () => {
    expect(result('+', '0,1', '0,2')).toBe('0.3');
    expect(result('×', '1,5', '4')).toBe('6');
    expect(result('+', '1.5', '2,5')).toBe('4');
  });

  it('aceita números como entrada numérica do consumidor', () => {
    const outcome = expectSuccess(calculate({ operator: '+', operandA: 2, operandB: 3 }));
    expect(outcome.result).toBe('5');
  });
});

describe('precisão e arredondamento', () => {
  it('arredonda dízimas à precisão definida no contrato', () => {
    const outcome = expectSuccess(calculate({ operator: '÷', operandA: '1', operandB: '3' }));
    expect(outcome.precision).toBe(10);
    expect(outcome.result).toBe('0.3333333333');
  });

  it('arredonda meio-para-cima sobre o valor absoluto', () => {
    expect(result('÷', '2', '3')).toBe('0.6666666667');
    expect(result('÷', '1', '6')).toBe('0.1666666667');
    expect(result('÷', '-2', '3')).toBe('-0.6666666667');
  });

  it('permite afinar a precisão por chamada', () => {
    expect(
      expectSuccess(calculate({ operator: '÷', operandA: '5', operandB: '2' }, { precision: 0 })).result,
    ).toBe('3');
    expect(
      expectSuccess(calculate({ operator: '÷', operandA: '-5', operandB: '2' }, { precision: 0 })).result,
    ).toBe('-3');
    expect(
      expectSuccess(calculate({ operator: '÷', operandA: '1', operandB: '3' }, { precision: 2 })).result,
    ).toBe('0.33');
  });

  it('rejeita uma precisão fora do contrato (erro de programação)', () => {
    expect(() => calculate({ operator: '+', operandA: '1', operandB: '1' }, { precision: 11 })).toThrow(
      RangeError,
    );
    expect(() => calculate({ operator: '+', operandA: '1', operandB: '1' }, { precision: -1 })).toThrow(
      RangeError,
    );
  });
});

describe('erros tipados', () => {
  it('devolve INVALID_OPERATOR para operador não suportado, sem lançar exceção', () => {
    const failure = expectFailure(calculate({ operator: '%', operandA: '2', operandB: '3' }));
    expect(failure.error.code).toBe('INVALID_OPERATOR');
    expect(failure.error.field).toBe('operator');
    expect(failure.error.reason).toBe('unsupported-operator');
    expect(failure.error.input).toBe('%');
    expect(() => calculate({ operator: '%', operandA: '2', operandB: '3' })).not.toThrow();
  });

  it('devolve DIVISION_BY_ZERO e nenhum resultado numérico', () => {
    const failure = expectFailure(calculate({ operator: '÷', operandA: '9', operandB: '0' }));
    expect(failure.error.code).toBe('DIVISION_BY_ZERO');
    expect(failure.error.message).toBe('Divisão por zero');
    expect(failure.error.field).toBe('operandB');
    expect(failure).not.toHaveProperty('result');
    expect(failure).not.toHaveProperty('value');
  });

  it('deteta divisor zero com casas decimais ou sinal', () => {
    expect(expectFailure(calculate({ operator: '÷', operandA: '9', operandB: '0.00' })).error.code).toBe(
      'DIVISION_BY_ZERO',
    );
    expect(expectFailure(calculate({ operator: '÷', operandA: '9', operandB: '-0' })).error.code).toBe(
      'DIVISION_BY_ZERO',
    );
  });

  it('identifica o operando vazio', () => {
    const failure = expectFailure(calculate({ operator: '+', operandA: '', operandB: '3' }));
    expect(failure.error.code).toBe('INVALID_OPERAND');
    expect(failure.error.reason).toBe('empty');
    expect(failure.error.field).toBe('operandA');
    expect(failure.error.message).toContain('Operando A');
  });

  it('identifica o operando não numérico', () => {
    const failure = expectFailure(calculate({ operator: '+', operandA: '2', operandB: 'abc' }));
    expect(failure.error.code).toBe('INVALID_OPERAND');
    expect(failure.error.reason).toBe('not-a-number');
    expect(failure.error.field).toBe('operandB');
    expect(failure.error.message).toContain('Operando B');
    expect(failure.error.message).toContain('abc');
  });

  it.each(['abc', '1.2.3', '1,2.3', '1e5', '--2', ' ', 'Infinity', 'NaN'])(
    'rejeita o input não numérico %j',
    (operand) => {
      const failure = expectFailure(calculate({ operator: '+', operandA: operand, operandB: '1' }));
      expect(failure.error.code).toBe('INVALID_OPERAND');
    },
  );

  it('sinaliza operandos acima da magnitude máxima', () => {
    const failure = expectFailure(calculate({ operator: '+', operandA: '1000000000001', operandB: '1' }));
    expect(failure.error.code).toBe('INVALID_OPERAND');
    expect(failure.error.reason).toBe('out-of-range');
  });

  it('sinaliza resultados acima da magnitude máxima (overflow)', () => {
    const failure = expectFailure(
      calculate({ operator: '×', operandA: String(MAX_MAGNITUDE), operandB: String(MAX_MAGNITUDE) }),
    );
    expect(failure.error.code).toBe('NUMERIC_OVERFLOW');
    expect(failure.error.field).toBe('result');
  });

  it('valida o operador antes dos operandos', () => {
    const failure = expectFailure(calculate({ operator: '%', operandA: 'abc', operandB: '' }));
    expect(failure.error.code).toBe('INVALID_OPERATOR');
  });

  it('valida o operando A antes do operando B', () => {
    const failure = expectFailure(calculate({ operator: '+', operandA: 'abc', operandB: 'def' }));
    expect(failure.error.field).toBe('operandA');
  });
});

describe('registo de operações', () => {
  it('expõe exatamente os operadores suportados', () => {
    expect(Object.keys(OPERATIONS).sort()).toEqual([...SUPPORTED_OPERATORS].sort());
  });

  it('resolve aliases ASCII e símbolos canónicos', () => {
    expect(resolveOperator('+')).toBe('+');
    expect(resolveOperator('*')).toBe('×');
    expect(resolveOperator('x')).toBe('×');
    expect(resolveOperator('/')).toBe('÷');
    expect(resolveOperator('÷')).toBe('÷');
    expect(resolveOperator(' − ')).toBe('-');
    expect(resolveOperator('%')).toBeNull();
  });
});
