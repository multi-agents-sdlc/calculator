/**
 * Erros de domínio da calculadora.
 *
 * Todas as falhas esperadas (validação de entrada e exceções matemáticas) são
 * representadas por um `CalculationError` com um `code` estável. A mensagem
 * transportada pelo erro é *interna* — serve para diagnóstico — e nunca deve
 * ser mostrada ao utilizador final; para isso existe o catálogo de mensagens
 * em `messages.ts`.
 */

export type CalculationErrorCode =
  | "MISSING_INPUT"
  | "INVALID_INPUT_FORMAT"
  | "INVALID_OPERAND"
  | "INVALID_OPERATOR"
  | "DIVISION_BY_ZERO";

export class CalculationError extends Error {
  readonly code: CalculationErrorCode;

  constructor(code: CalculationErrorCode, internalMessage: string) {
    super(internalMessage);
    this.name = "CalculationError";
    this.code = code;
    // Preserva a cadeia de protótipos ao compilar para ES2022.
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function isCalculationError(error: unknown): error is CalculationError {
  return error instanceof CalculationError;
}

export function missingInput(field: string): CalculationError {
  return new CalculationError("MISSING_INPUT", `Campo obrigatório ausente: ${field}.`);
}

export function invalidInputFormat(rawLine: string): CalculationError {
  return new CalculationError(
    "INVALID_INPUT_FORMAT",
    `Formato de operação inválido: "${rawLine}". Esperado "operando operador operando".`,
  );
}

export function invalidOperand(field: string, rawValue: string): CalculationError {
  return new CalculationError(
    "INVALID_OPERAND",
    `Operando "${field}" não é numérico: "${rawValue}".`,
  );
}

export function invalidOperator(rawValue: string): CalculationError {
  return new CalculationError("INVALID_OPERATOR", `Operador não suportado: "${rawValue}".`);
}

export function divisionByZero(): CalculationError {
  return new CalculationError("DIVISION_BY_ZERO", "Tentativa de divisão por zero.");
}
