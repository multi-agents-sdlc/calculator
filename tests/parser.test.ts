import { describe, expect, it } from 'vitest';

import {
  DECIMAL_SEPARATOR,
  EXPRESSION_FORMAT,
  EXPECTED_TOKEN_COUNT,
  SUPPORTED_OPERATORS,
  isParseFailure,
  isSupportedOperator,
  parseExpression,
} from '../src/parser.js';

/**
 * Helper de teste: exige sucesso e devolve a estrutura interpretada,
 * falhando com a mensagem do erro caso o parser tenha rejeitado a entrada.
 */
function expectParsed(input: string) {
  const result = parseExpression(input);

  if (!result.ok) {
    throw new Error(`Esperava sucesso para "${input}", mas obteve ${result.error.code}: ${result.error.message}`);
  }

  return result.expression;
}

/**
 * Helper de teste: exige falha e devolve o erro tipado.
 */
function expectError(input: string) {
  const result = parseExpression(input);

  if (result.ok) {
    throw new Error(`Esperava erro para "${input}", mas obteve ${JSON.stringify(result.expression)}`);
  }

  return result.error;
}

describe('parseExpression – casos de sucesso', () => {
  it('interpreta "2 + 3" como 2, +, 3', () => {
    expect(expectParsed('2 + 3')).toEqual({
      leftOperand: 2,
      operator: '+',
      rightOperand: 3,
    });
  });

  it.each([
    ['10 - 4', 10, '-', 4],
    ['6 * 7', 6, '*', 7],
    ['9 / 3', 9, '/', 3],
  ] as const)('interpreta "%s"', (input, left, operator, right) => {
    expect(expectParsed(input)).toEqual({
      leftOperand: left,
      operator,
      rightOperand: right,
    });
  });

  it('aceita espaços em excesso e devolve 7.5 / 2', () => {
    expect(expectParsed('  7.5   /  2 ')).toEqual({
      leftOperand: 7.5,
      operator: '/',
      rightOperand: 2,
    });
  });

  it('aceita tabs e novas linhas como separadores', () => {
    expect(expectParsed('\t2\t+\n3\n')).toEqual({
      leftOperand: 2,
      operator: '+',
      rightOperand: 3,
    });
  });

  it('reconhece "-5" como operando negativo, não como operador inválido', () => {
    const expression = expectParsed('-5 + 2');

    expect(expression.leftOperand).toBe(-5);
    expect(expression.operator).toBe('+');
    expect(expression.rightOperand).toBe(2);
  });

  it.each([
    ['5 - -2', 5, '-', -2],
    ['-2 * -3', -2, '*', -3],
    ['+3 / +6', 3, '/', 0.5],
    ['.5 + .25', 0.5, '+', 0.25],
    ['7.5 / 2', 7.5, '/', 2],
    ['0 * 0', 0, '*', 0],
    ['-0.5 + 1.25', -0.5, '+', 1.25],
    ['1000 - 0.001', 1000, '-', 0.001],
  ] as const)('interpreta "%s"', (input, left, operator, right) => {
    expect(expectParsed(input)).toEqual({
      leftOperand: left,
      operator,
      rightOperand: right,
    });
  });

  it('preserva decimais exatos, sem arredondamento para inteiro', () => {
    const expression = expectParsed('7.5 / 2');

    expect(expression.leftOperand).toBe(7.5);
    expect(Number.isInteger(expression.leftOperand)).toBe(false);
  });

  it('não executa o cálculo: devolve apenas a estrutura interpretada', () => {
    const expression = expectParsed('2 + 3');

    expect(Object.keys(expression).sort()).toEqual(['leftOperand', 'operator', 'rightOperand']);
    expect(expression).not.toHaveProperty('result');
    expect(expression).not.toHaveProperty('value');
  });

  it('é determinístico para a mesma entrada', () => {
    expect(parseExpression('  7.5   /  2 ')).toEqual(parseExpression('  7.5   /  2 '));
  });

  it('distingue resultados de sucesso e de erro com type guards', () => {
    const success = parseExpression('2 + 3');
    const failure = parseExpression('5 +');

    expect(success.ok).toBe(true);
    expect(isParseFailure(success)).toBe(false);
    expect(failure.ok).toBe(false);
    expect(isParseFailure(failure)).toBe(true);
  });
});

describe('parseExpression – operador desconhecido', () => {
  it('rejeita "5 ^ 2" e não devolve estrutura interpretada', () => {
    const result = parseExpression('5 ^ 2');

    expect(result.ok).toBe(false);
    expect(result).not.toHaveProperty('expression');

    const error = expectError('5 ^ 2');
    expect(error.code).toBe('UNKNOWN_OPERATOR');

    if (error.code === 'UNKNOWN_OPERATOR') {
      expect(error.token).toBe('^');
      expect(error.supportedOperators).toEqual([...SUPPORTED_OPERATORS]);
      expect(error.input).toBe('5 ^ 2');
      expect(error.message).toContain('Operador desconhecido');
      expect(error.message).toContain(EXPRESSION_FORMAT);
    }
  });

  it.each([['5 % 2'], ['5 ^ 2'], ['5 x 2'], ['5 and 2']])('rejeita o operador de "%s"', (input) => {
    expect(expectError(input).code).toBe('UNKNOWN_OPERATOR');
  });
});

describe('parseExpression – operandos inválidos', () => {
  it('rejeita "abc + 2" identificando o operando esquerdo', () => {
    const error = expectError('abc + 2');

    expect(error.code).toBe('INVALID_OPERAND');

    if (error.code === 'INVALID_OPERAND') {
      expect(error.operand).toBe('left');
      expect(error.token).toBe('abc');
      expect(error.message).toContain(EXPRESSION_FORMAT);
    }
  });

  it('rejeita "5 + abc" identificando o operando direito', () => {
    const error = expectError('5 + abc');

    expect(error.code).toBe('INVALID_OPERAND');

    if (error.code === 'INVALID_OPERAND') {
      expect(error.operand).toBe('right');
      expect(error.token).toBe('abc');
    }
  });

  it.each([
    ['1.2.3 + 2'],
    ['1e3 + 2'],
    ['NaN + 2'],
    ['Infinity - 1'],
    ['0x10 + 1'],
  ])('rejeita o número malformado de "%s"', (input) => {
    expect(expectError(input).code).toBe('INVALID_OPERAND');
  });

  it('rejeita a vírgula como separador decimal e documenta o ponto', () => {
    const error = expectError('1,5 + 2');

    expect(error.code).toBe('INVALID_OPERAND');
    expect(error.message).toContain(DECIMAL_SEPARATOR);
  });

  it('rejeita sinal separado do número', () => {
    expect(expectError('- 5 + 2').code).toBe('INVALID_TOKEN_COUNT');
  });
});

describe('parseExpression – número de tokens inválido', () => {
  it('rejeita "5 +" com erro de formato', () => {
    const error = expectError('5 +');

    expect(error.code).toBe('INVALID_TOKEN_COUNT');

    if (error.code === 'INVALID_TOKEN_COUNT') {
      expect(error.expectedTokenCount).toBe(EXPECTED_TOKEN_COUNT);
      expect(error.actualTokenCount).toBe(2);
      expect(error.message).toContain(EXPRESSION_FORMAT);
    }
  });

  it.each([['2 + 3 + 4'], ['2'], ['(2 + 3) + 1'], ['2 3']])(
    'rejeita "%s" por número de tokens',
    (input) => {
      expect(expectError(input).code).toBe('INVALID_TOKEN_COUNT');
    },
  );

  it.each([[''], ['   '], ['\t\n']])('rejeita a entrada vazia %j', (input) => {
    const error = expectError(input);

    expect(error.code).toBe('EMPTY_INPUT');
    expect(error.message).toContain(EXPRESSION_FORMAT);
  });
});

describe('isSupportedOperator', () => {
  it('aceita apenas +, -, * e /', () => {
    for (const operator of SUPPORTED_OPERATORS) {
      expect(isSupportedOperator(operator)).toBe(true);
    }

    for (const token of ['^', '%', 'x', '', '++', 'plus']) {
      expect(isSupportedOperator(token)).toBe(false);
    }
  });
});
