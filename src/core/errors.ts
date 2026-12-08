/**
 * Catálogo de erros tipados do núcleo de cálculo.
 *
 * Regras do contrato (ver `docs/calculation-contract.md`):
 * - `calculate()` nunca lança exceção para input de utilizador; devolve sempre
 *   um `CalculationOutcome` discriminado por `ok`.
 * - Todos os erros partilham a mesma forma (`CalculationError`) para que a UI
 *   possa apresentar a mensagem junto do controlo indicado em `field`.
 * - Os `code` são estáveis e fazem parte do contrato: não devem ser renomeados.
 */

/** Códigos de erro estáveis do núcleo de cálculo. */
export const CALCULATION_ERROR_CODES = [
  'INVALID_OPERATOR',
  'INVALID_OPERAND',
  'DIVISION_BY_ZERO',
  'NUMERIC_OVERFLOW',
] as const;

export type CalculationErrorCode = (typeof CALCULATION_ERROR_CODES)[number];

/** Operandos de uma operação binária. */
export type OperandField = 'operandA' | 'operandB';

/** Campo da interação a que o erro deve ser associado pela UI. */
export type CalculationErrorField = OperandField | 'operator' | 'result';

/**
 * Detalhe estruturado do motivo do erro. Complementa `code` sem o substituir:
 * a UI decide pela `code`, o detalhe serve para mensagens mais específicas.
 */
export type CalculationErrorReason =
  | 'unsupported-operator'
  | 'empty'
  | 'not-a-number'
  | 'out-of-range'
  | 'zero-divisor'
  | 'result-out-of-range';

/** Erro tipado devolvido por `calculate()`. */
export interface CalculationError {
  readonly code: CalculationErrorCode;
  readonly reason: CalculationErrorReason;
  /** Mensagem em português pronta a apresentar ao utilizador. */
  readonly message: string;
  /** Campo a que a mensagem deve ser visualmente associada. */
  readonly field: CalculationErrorField;
  /** Texto original do input que provocou o erro (já em string). */
  readonly input: string;
}

/** Operador não suportado (ex.: `%`). Não lança exceção: devolve erro tipado. */
export function invalidOperatorError(rawOperator: string): CalculationError {
  const input = typeof rawOperator === 'string' ? rawOperator : String(rawOperator);
  return {
    code: 'INVALID_OPERATOR',
    reason: 'unsupported-operator',
    field: 'operator',
    input,
    message: `Operador inválido: "${input}". Operadores suportados: +, -, ×, ÷.`,
  };
}

/** Operando vazio, não numérico (ex.: `abc`) ou fora da magnitude máxima. */
export function invalidOperandError(
  field: OperandField,
  raw: string,
  reason: Extract<CalculationErrorReason, 'empty' | 'not-a-number' | 'out-of-range'>,
): CalculationError {
  const label = field === 'operandA' ? 'A' : 'B';
  const explanation =
    reason === 'empty'
      ? 'o campo está vazio'
      : reason === 'out-of-range'
        ? 'o valor excede a magnitude máxima permitida (1 000 000 000 000)'
        : 'não é um número válido';

  return {
    code: 'INVALID_OPERAND',
    reason,
    field,
    input: raw,
    message: `Operando ${label} inválido: "${raw}" — ${explanation}. Introduza um número, por exemplo 12, -3, 4.5 ou 4,5.`,
  };
}

/** Divisão por zero (divisor numericamente igual a `0`). */
export function divisionByZeroError(divisorInput = '0'): CalculationError {
  return {
    code: 'DIVISION_BY_ZERO',
    reason: 'zero-divisor',
    field: 'operandB',
    input: divisorInput,
    message: 'Divisão por zero',
  };
}

/** Resultado fora da magnitude máxima suportada pelo produto. */
export function numericOverflowError(rawResult: string): CalculationError {
  return {
    code: 'NUMERIC_OVERFLOW',
    reason: 'result-out-of-range',
    field: 'result',
    input: rawResult,
    message: `Resultado fora do intervalo suportado: "${rawResult}". O limite é 1 000 000 000 000.`,
  };
}
