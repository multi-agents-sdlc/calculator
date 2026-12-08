/**
 * Rastreabilidade dos critérios de aceitação da User Story (#145) para a suíte.
 *
 * Cada critério tem aqui um teste explícito, além dos testes detalhados por
 * operação em `tests/addition|subtraction|multiplication|division.test.ts`.
 */

import { describe, expect, it } from 'vitest';

import {
  DivisionByZeroError,
  InvalidOperandError,
  calculate,
  type CalculationResult,
  type DecimalInput,
  type Operator,
} from '../src/index.js';
import { captureError } from './helpers/capture-error.js';

interface AcceptanceCase {
  readonly id: string;
  readonly criterion: string;
  readonly operator: Operator;
  readonly left: DecimalInput;
  readonly right: DecimalInput;
  readonly expected: string;
  readonly expectedAsInteger: boolean;
}

const ACCEPTANCE_CASES: readonly AcceptanceCase[] = [
  {
    id: 'AC-01',
    criterion: '2 + 3 = 5, apresentado como inteiro',
    operator: 'add',
    left: '2',
    right: '3',
    expected: '5',
    expectedAsInteger: true,
  },
  {
    id: 'AC-02',
    criterion: '1,5 + 2,25 = 3,75',
    operator: 'add',
    left: '1,5',
    right: '2,25',
    expected: '3.75',
    expectedAsInteger: false,
  },
  {
    id: 'AC-03',
    criterion: '3 - 5 = -2, com sinal negativo preservado',
    operator: 'subtract',
    left: '3',
    right: '5',
    expected: '-2',
    expectedAsInteger: true,
  },
  {
    id: 'AC-04',
    criterion: '10,5 - 0,5 = 10, sem parte decimal residual',
    operator: 'subtract',
    left: '10,5',
    right: '0,5',
    expected: '10',
    expectedAsInteger: true,
  },
  {
    id: 'AC-05',
    criterion: '4 × 3 = 12',
    operator: 'multiply',
    left: '4',
    right: '3',
    expected: '12',
    expectedAsInteger: true,
  },
  {
    id: 'AC-06',
    criterion: '0,1 × 0,2 = 0,02, sem erro de vírgula flutuante',
    operator: 'multiply',
    left: '0,1',
    right: '0,2',
    expected: '0.02',
    expectedAsInteger: false,
  },
  {
    id: 'AC-07',
    criterion: '10 ÷ 4 = 2,5',
    operator: 'divide',
    left: '10',
    right: '4',
    expected: '2.5',
    expectedAsInteger: false,
  },
  {
    id: 'AC-08',
    criterion: '10 ÷ 2 = 5, apresentado como inteiro',
    operator: 'divide',
    left: '10',
    right: '2',
    expected: '5',
    expectedAsInteger: true,
  },
  {
    id: 'AC-10a',
    criterion: 'identidade do zero na adição (0 + 7 = 7)',
    operator: 'add',
    left: '0',
    right: '7',
    expected: '7',
    expectedAsInteger: true,
  },
  {
    id: 'AC-10b',
    criterion: 'identidade do zero na subtração (7 - 0 = 7)',
    operator: 'subtract',
    left: '7',
    right: '0',
    expected: '7',
    expectedAsInteger: true,
  },
  {
    id: 'AC-10c',
    criterion: 'identidade do zero na multiplicação (0 × 7 = 0)',
    operator: 'multiply',
    left: '0',
    right: '7',
    expected: '0',
    expectedAsInteger: true,
  },
  {
    id: 'AC-12',
    criterion: 'decimais exatos terminados em zeros não mostram zeros supérfluos (2,50 → 2,5)',
    operator: 'add',
    left: '2,50',
    right: '0',
    expected: '2.5',
    expectedAsInteger: false,
  },
];

function run(cases: readonly AcceptanceCase[]): readonly CalculationResult[] {
  return cases.map((testCase) => calculate(testCase.operator, testCase.left, testCase.right));
}

describe('critérios de aceitação da User Story', () => {
  it.each(ACCEPTANCE_CASES.map((testCase) => [testCase.id, testCase] as const))(
    '%s — %s',
    (id, testCase: AcceptanceCase) => {
      const result = run([testCase])[0] as CalculationResult;

      expect(result.operator, `${id}: operador aplicado`).toBe(testCase.operator);
      expect(result.formatted, `${id}: ${testCase.criterion}`).toBe(testCase.expected);
      expect(result.isInteger, `${id}: apresentação como inteiro`).toBe(testCase.expectedAsInteger);
    },
  );

  it('AC-09 — divisor 0 devolve erro explícito e nenhum resultado numérico', () => {
    const error = captureError(() => calculate('divide', '10', '0'));

    expect(error).toBeInstanceOf(DivisionByZeroError);
    expect((error as DivisionByZeroError).code).toBe('DIVISION_BY_ZERO');
    expect((error as Error).message).toMatch(/divisão por zero/i);
    expect(error).not.toHaveProperty('value');
    expect(error).not.toHaveProperty('formatted');
  });

  it('AC-11 — operando vazio/não numérico devolve erro de validação sem cálculo', () => {
    for (const invalid of ['', 'abc', '1,2,3']) {
      const error = captureError(() => calculate('add', invalid, '1'));

      expect(error, `operando "${invalid}"`).toBeInstanceOf(InvalidOperandError);
      expect((error as InvalidOperandError).code).toBe('INVALID_OPERAND');
      expect(error).not.toHaveProperty('value');
    }
  });

  it('a suíte é idempotente: duas execuções consecutivas produzem o mesmo resultado', () => {
    const first = run(ACCEPTANCE_CASES).map((result) => result.formatted);
    const second = run(ACCEPTANCE_CASES).map((result) => result.formatted);

    expect(second).toEqual(first);
    expect(first).toEqual(ACCEPTANCE_CASES.map((testCase) => testCase.expected));
  });

  it('cada critério de aceitação tem identificador único (rastreabilidade)', () => {
    const ids = ACCEPTANCE_CASES.map((testCase) => testCase.id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining([
        'AC-01',
        'AC-02',
        'AC-03',
        'AC-04',
        'AC-05',
        'AC-06',
        'AC-07',
        'AC-08',
        'AC-10a',
        'AC-10b',
        'AC-10c',
        'AC-12',
      ]),
    );
  });
});
