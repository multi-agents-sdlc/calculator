import { describe, expect, it } from 'vitest';

import { calculate } from '../src/domain/calculator.js';
import {
  DIVISION_BY_ZERO_CODE,
  DIVISION_BY_ZERO_MESSAGE,
  INVALID_OPERAND_CODE,
} from '../src/domain/errors.js';

describe('calculate("divide") — apresentação do resultado', () => {
  it('apresenta 9 ÷ 2 como "4.5" numa única confirmação', () => {
    const result = calculate('divide', '9', '2');

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.display).toBe('4.5');
    expect(result.symbol).toBe('÷');
    expect(result.operands).toHaveLength(2);
  });

  it('apresenta -7.5 ÷ 2.5 como "-3" (sem casas decimais supérfluas)', () => {
    const result = calculate('divide', '-7.5', '2.5');
    expect(result.ok && result.display).toBe('-3');
  });

  it('apresenta 0 ÷ 5 como "0"', () => {
    const result = calculate('divide', '0', '5');
    expect(result.ok && result.display).toBe('0');
  });

  it('apresenta 1 ÷ 3 arredondado à precisão do produto', () => {
    const result = calculate('divide', '1', '3');
    expect(result.ok && result.display).toBe('0.3333333333');
  });

  it('aceita inteiros e decimais escritos com vírgula', () => {
    const result = calculate('divide', '7,5', '2,5');
    expect(result.ok && result.display).toBe('3');
  });
});

describe('calculate("divide") — "Divisão por zero"', () => {
  it('devolve o erro tipado e nenhum resultado numérico', () => {
    const result = calculate('divide', '10', '0');

    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.error.code).toBe(DIVISION_BY_ZERO_CODE);
    expect(result.error.message).toBe(DIVISION_BY_ZERO_MESSAGE);
    expect('display' in result).toBe(false);
    expect('value' in result).toBe(false);
  });
});

describe('calculate — validação de operandos', () => {
  it('identifica o operando A quando não é numérico', () => {
    const result = calculate('divide', 'abc', '2');

    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.error.code).toBe(INVALID_OPERAND_CODE);
    if (result.error.code !== INVALID_OPERAND_CODE) return;
    expect(result.error.operand).toBe('operandA');
    expect(result.error.message).toContain('Operando A');
    expect(result.error.message).toContain('abc');
  });

  it('identifica o operando B quando está vazio', () => {
    const result = calculate('divide', '9', '   ');

    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.error.code).toBe(INVALID_OPERAND_CODE);
    if (result.error.code !== INVALID_OPERAND_CODE) return;
    expect(result.error.operand).toBe('operandB');
    expect(result.error.message).toContain('Operando B');
    expect(result.error.message).toContain('(vazio)');
  });

  it('não executa a operação quando a validação falha', () => {
    // O divisor inválido é reportado antes de qualquer cálculo, logo não
    // existe erro de divisão por zero nem resultado.
    const result = calculate('divide', '10', '');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe(INVALID_OPERAND_CODE);
  });

  it('rejeita formatos ambíguos ("1.2.3", "--2", "1e5")', () => {
    for (const invalid of ['1.2.3', '--2', '1e5', '3,5,1', 'abc']) {
      const result = calculate('divide', invalid, '2');
      expect(result.ok).toBe(false);
    }
  });
});

describe('calculate — restantes operações (contexto da user story)', () => {
  it.each([
    ['add', '2', '3', '5'],
    ['subtract', '7.5', '2.5', '5'],
    ['multiply', '1.5', '4', '6'],
    ['add', '-3', '5', '2'],
    ['multiply', '-2.5', '-4', '10'],
    ['add', '0.1', '0.2', '0.3'],
    ['multiply', '0.1', '0.2', '0.02'],
  ] as const)('%s(%s, %s) apresenta "%s"', (operation, a, b, expected) => {
    const result = calculate(operation, a, b);
    expect(result.ok && result.display).toBe(expected);
  });
});
