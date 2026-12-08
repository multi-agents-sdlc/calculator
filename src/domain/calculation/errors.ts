import { OPERATOR_SYMBOLS, SUPPORTED_OPERATOR_SYMBOLS, type Operator } from "./operators";

/** Erros de validação de operando, identificáveis pelo consumidor. */
export const OPERAND_ERROR_CODES = ["OPERAND_EMPTY", "OPERAND_NOT_NUMERIC", "OPERAND_INVALID_FORMAT"] as const;

/** Erros de operador: fora do conjunto suportado ou ainda sem implementação. */
export const OPERATOR_ERROR_CODES = ["OPERATOR_UNSUPPORTED", "OPERATOR_NOT_IMPLEMENTED"] as const;

/**
 * Erro aritmético reservado pelo contrato. É produzido pela operação de
 * divisão (task seguinte) e nunca pelo motor genérico.
 */
export const ARITHMETIC_ERROR_CODES = ["DIVISION_BY_ZERO"] as const;

export type OperandErrorCode = (typeof OPERAND_ERROR_CODES)[number];
export type OperatorErrorCode = (typeof OPERATOR_ERROR_CODES)[number];
export type ArithmeticErrorCode = (typeof ARITHMETIC_ERROR_CODES)[number];
export type CalculationErrorCode = OperandErrorCode | OperatorErrorCode | ArithmeticErrorCode;

/** Posição do operando que falhou a validação. */
export type OperandPosition = "A" | "B";

/**
 * Erro tipado do motor de cálculo.
 *
 * É um valor devolvido (nunca uma exceção) para que a interface possa decidir
 * como apresentar a falha. `code` é o identificador estável; `message` é texto
 * seguro para o utilizador final e não expõe detalhes internos.
 */
export interface CalculationError {
  readonly ok: false;
  readonly code: CalculationErrorCode;
  readonly message: string;
  /** Presente apenas quando o erro é de validação de operando. */
  readonly operand?: OperandPosition;
}

export function isCalculationError(value: unknown): value is CalculationError {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { ok?: unknown }).ok === false &&
    typeof (value as { code?: unknown }).code === "string"
  );
}

export function operandEmptyError(operand: OperandPosition): CalculationError {
  return { ok: false, code: "OPERAND_EMPTY", message: `O operando ${operand} é obrigatório.`, operand };
}

export function operandNotNumericError(operand: OperandPosition): CalculationError {
  return { ok: false, code: "OPERAND_NOT_NUMERIC", message: `O operando ${operand} tem de ser um número.`, operand };
}

export function operandInvalidFormatError(operand: OperandPosition): CalculationError {
  return {
    ok: false,
    code: "OPERAND_INVALID_FORMAT",
    message: `O operando ${operand} tem um formato inválido. Utilize apenas dígitos e uma vírgula decimal (ex.: 12,5).`,
    operand,
  };
}

export function operatorUnsupportedError(): CalculationError {
  return {
    ok: false,
    code: "OPERATOR_UNSUPPORTED",
    message: `Operador não suportado. Utilize um de: ${SUPPORTED_OPERATOR_SYMBOLS}.`,
  };
}

export function operatorNotImplementedError(operator: Operator): CalculationError {
  return {
    ok: false,
    code: "OPERATOR_NOT_IMPLEMENTED",
    message: `A operação "${OPERATOR_SYMBOLS[operator]}" ainda não está disponível.`,
  };
}

export function divisionByZeroError(): CalculationError {
  return { ok: false, code: "DIVISION_BY_ZERO", message: "Não é possível dividir por zero." };
}
