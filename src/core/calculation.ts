/**
 * Contrato do núcleo de cálculo.
 *
 * Ponto de entrada único para todas as operações binárias do produto:
 *
 * ```ts
 * const outcome = calculate({ operator: '+', operandA: '0.1', operandB: '0.2' });
 * if (outcome.ok) outcome.result; // "0.3"
 * else outcome.error.code;        // "INVALID_OPERATOR" | "INVALID_OPERAND" | ...
 * ```
 *
 * Toda a normalização (arredondamento à precisão do contrato, remoção de casas
 * decimais supérfluas, validação de magnitude) vive em `decimal.ts` e é
 * aplicada aqui, uma única vez. Novas operações registam-se em `OPERATIONS` e
 * reutilizam: o mesmo ponto de entrada, a mesma normalização e o mesmo catálogo
 * de erros — não devem duplicar lógica de normalização.
 */

import {
  DECIMAL_PRECISION,
  addDecimals,
  decimalToNumber,
  decimalToString,
  divideDecimals,
  isDecimalOutOfRange,
  isDecimalZero,
  multiplyDecimals,
  parseDecimal,
  subtractDecimals,
  type DecimalValue,
} from './decimal.js';
import {
  divisionByZeroError,
  invalidOperandError,
  invalidOperatorError,
  numericOverflowError,
  type CalculationError,
  type OperandField,
} from './errors.js';

/** Operadores canónicos suportados pelo contrato. */
export const SUPPORTED_OPERATORS = ['+', '-', '×', '÷'] as const;

export type Operator = (typeof SUPPORTED_OPERATORS)[number];

/** Aliases aceites na entrada (teclado/ASCII) mapeados para o operador canónico. */
const OPERATOR_ALIASES: Readonly<Record<string, Operator>> = Object.freeze({
  '+': '+',
  '-': '-',
  '−': '-', // U+2212 minus sign
  '×': '×',
  x: '×',
  X: '×',
  '*': '×',
  '÷': '÷',
  '/': '÷',
  ':': '÷',
});

export interface OperationContext {
  /** Casas decimais máximas do resultado (0..DECIMAL_PRECISION). */
  readonly precision: number;
}

/** Função pura que implementa uma operação sobre decimais exactos. */
export type OperationEvaluator = (
  operandA: DecimalValue,
  operandB: DecimalValue,
  context: OperationContext,
) => DecimalValue;

export interface OperationDefinition {
  readonly evaluate: OperationEvaluator;
  /** Quando `true`, divisor numericamente zero devolve DIVISION_BY_ZERO. */
  readonly rejectsZeroDivisor: boolean;
}

/**
 * Registo de operações: a única extensão necessária para suportar uma nova
 * operação é acrescentar uma entrada aqui (e o símbolo em SUPPORTED_OPERATORS).
 */
export const OPERATIONS: Readonly<Record<Operator, OperationDefinition>> = Object.freeze({
  '+': { evaluate: (a, b) => addDecimals(a, b), rejectsZeroDivisor: false },
  '-': { evaluate: (a, b) => subtractDecimals(a, b), rejectsZeroDivisor: false },
  '×': { evaluate: (a, b, context) => multiplyDecimals(a, b, context.precision), rejectsZeroDivisor: false },
  '÷': { evaluate: (a, b, context) => divideDecimals(a, b, context.precision), rejectsZeroDivisor: true },
});

export interface CalculationInput {
  /** Operador como chega da UI: `+`, `-`, `×`, `÷` ou alias ASCII. */
  readonly operator: string;
  readonly operandA: string | number;
  readonly operandB: string | number;
}

export interface CalculationOptions {
  /** Casas decimais máximas do resultado. Por omissão: DECIMAL_PRECISION. */
  readonly precision?: number;
}

export interface CalculationSuccess {
  readonly ok: true;
  /** Operador canónico efetivamente aplicado. */
  readonly operator: Operator;
  /** Operandos normalizados (representação canónica usada no cálculo). */
  readonly operands: { readonly operandA: string; readonly operandB: string };
  /** Resultado normalizado, pronto a apresentar (ex.: `"0.3"`, `"4"`). */
  readonly result: string;
  /** Resultado como número, para consumidores numéricos dentro do intervalo seguro. */
  readonly value: number;
  /** Precisão decimal aplicada. */
  readonly precision: number;
}

export interface CalculationFailure {
  readonly ok: false;
  readonly error: CalculationError;
}

export type CalculationOutcome = CalculationSuccess | CalculationFailure;

/** Resolve o operador de entrada, devolvendo `null` quando não é suportado. */
export function resolveOperator(rawOperator: string): Operator | null {
  if (typeof rawOperator !== 'string') return null;
  const normalized = rawOperator.trim();
  return OPERATOR_ALIASES[normalized] ?? null;
}

function resolvePrecision(precision: number | undefined): number {
  if (precision === undefined) return DECIMAL_PRECISION;
  if (!Number.isInteger(precision) || precision < 0 || precision > DECIMAL_PRECISION) {
    throw new RangeError(
      `precision deve ser um inteiro entre 0 e ${DECIMAL_PRECISION} (recebido: ${precision}).`,
    );
  }
  return precision;
}

type OperandParseOutcome =
  | { readonly ok: true; readonly value: DecimalValue }
  | { readonly ok: false; readonly error: CalculationError };

function parseOperand(input: string | number | null | undefined, field: OperandField): OperandParseOutcome {
  const raw = input ?? '';
  const text = typeof raw === 'number' ? String(raw) : raw;
  const parsed = parseDecimal(text);

  if (parsed.ok) return { ok: true, value: parsed.value };
  return { ok: false, error: invalidOperandError(field, text, parsed.reason) };
}

/**
 * Executa uma operação binária e devolve o resultado normalizado ou um erro tipado.
 *
 * Ordem de validação (contrato): operador → operando A → operando B →
 * divisor zero → magnitude do resultado. Determinística, para que a UI mostre
 * sempre o mesmo erro prioritário.
 */
export function calculate(
  input: CalculationInput,
  options: CalculationOptions = {},
): CalculationOutcome {
  const precision = resolvePrecision(options.precision);

  const operator = resolveOperator(input.operator);
  if (operator === null) return { ok: false, error: invalidOperatorError(input.operator) };

  const operation = OPERATIONS[operator];

  const operandA = parseOperand(input.operandA, 'operandA');
  if (!operandA.ok) return { ok: false, error: operandA.error };

  const operandB = parseOperand(input.operandB, 'operandB');
  if (!operandB.ok) return { ok: false, error: operandB.error };

  if (operation.rejectsZeroDivisor && isDecimalZero(operandB.value)) {
    return {
      ok: false,
      error: divisionByZeroError(decimalToString(operandB.value)),
    };
  }

  const result = operation.evaluate(operandA.value, operandB.value, { precision });

  if (isDecimalOutOfRange(result)) {
    return { ok: false, error: numericOverflowError(decimalToString(result)) };
  }

  return {
    ok: true,
    operator,
    operands: {
      operandA: decimalToString(operandA.value),
      operandB: decimalToString(operandB.value),
    },
    result: decimalToString(result),
    value: decimalToNumber(result),
    precision,
  };
}
