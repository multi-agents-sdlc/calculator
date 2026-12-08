/**
 * Caso de uso de cálculo: valida o input do utilizador, resolve a operação e
 * devolve um resultado apresentável — tudo numa única interação de confirmação.
 */

import { DEFAULT_DECIMAL_PRECISION, formatDecimal } from "./decimal";
import {
  CalculationError,
  OPERAND_LABEL,
  type CalculationErrorDetails,
  type OperandPosition,
} from "./errors";
import { getOperation, type OperationSymbol } from "./operations";

/** Valor aceite para um operando: texto digitado pelo utilizador ou número já convertido. */
export type OperandInput = string | number;

export interface CalculationRequest {
  readonly left: OperandInput;
  readonly right: OperandInput;
  /** Símbolo (`×`) ou grafia alternativa (`*`) da operação. */
  readonly operation: string;
}

export interface CalculationOptions {
  /** Casas decimais do produto; por omissão `DEFAULT_DECIMAL_PRECISION`. */
  readonly precision?: number;
}

export interface CalculationSuccess {
  readonly ok: true;
  readonly operation: OperationSymbol;
  /** Resultado numérico, já normalizado. */
  readonly value: number;
  /** Resultado formatado para apresentação (sem casas supérfluas). */
  readonly formatted: string;
}

export interface CalculationFailure {
  readonly ok: false;
  readonly operation?: string;
  readonly error: CalculationErrorDetails;
}

export type CalculationOutcome = CalculationSuccess | CalculationFailure;

/** Formato decimal aceite: inteiros, decimais e sinal opcional (`-7.5`, `+3`, `.5`, `1,5`). */
const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;

/**
 * Converte um operando em número, lançando `INVALID_OPERAND` quando o valor é
 * vazio, não numérico ou não finitamente representável.
 */
export function parseOperand(input: OperandInput, position: OperandPosition): number {
  const label = OPERAND_LABEL[position];

  if (typeof input === "number") {
    if (!Number.isFinite(input)) {
      throw new CalculationError({
        code: "INVALID_OPERAND",
        message: `O ${label} deve ser um número finito.`,
        operand: position,
      });
    }

    return input;
  }

  if (typeof input !== "string") {
    throw new CalculationError({
      code: "INVALID_OPERAND",
      message: `O ${label} deve ser um número.`,
      operand: position,
    });
  }

  const raw = input.trim();

  if (raw === "") {
    throw new CalculationError({
      code: "INVALID_OPERAND",
      message: `O ${label} é obrigatório.`,
      operand: position,
    });
  }

  // Aceita a vírgula como separador decimal (uso corrente em português).
  const candidate = raw.replace(",", ".");

  if (!DECIMAL_PATTERN.test(candidate)) {
    throw new CalculationError({
      code: "INVALID_OPERAND",
      message: `O ${label} "${raw}" não é um número válido.`,
      operand: position,
    });
  }

  const parsed = Number(candidate);

  if (!Number.isFinite(parsed)) {
    throw new CalculationError({
      code: "INVALID_OPERAND",
      message: `O ${label} "${raw}" não é um número válido.`,
      operand: position,
    });
  }

  return parsed;
}

/**
 * Executa um cálculo completo.
 *
 * Devolve sempre um resultado discriminado: erro de validação, divisão por zero
 * ou operação desconhecida produzem `ok: false` com mensagem apresentável e sem
 * qualquer valor numérico.
 */
export function calculate(
  request: CalculationRequest,
  options: CalculationOptions = {},
): CalculationOutcome {
  const precision = options.precision ?? DEFAULT_DECIMAL_PRECISION;

  try {
    const operation = getOperation(request.operation);
    const left = parseOperand(request.left, "left");
    const right = parseOperand(request.right, "right");
    const value = operation.apply(left, right, precision);

    if (!Number.isFinite(value)) {
      return {
        ok: false,
        operation: operation.symbol,
        error: {
          code: "INVALID_OPERAND",
          message: "O resultado não é representável como número finito.",
          operation: operation.symbol,
        },
      };
    }

    return {
      ok: true,
      operation: operation.symbol,
      value,
      formatted: formatDecimal(value, precision),
    };
  } catch (error) {
    if (error instanceof CalculationError) {
      return {
        ok: false,
        operation: request.operation,
        error: {
          code: error.code,
          message: error.message,
          operand: error.operand,
          operation: error.operation ?? request.operation,
        },
      };
    }

    throw error;
  }
}

/**
 * Variante de `calculate` que devolve apenas o resultado numérico normalizado.
 * Útil em composições (cálculos encadeados) onde o erro deve propagar.
 */
export function calculateValue(
  request: CalculationRequest,
  options: CalculationOptions = {},
): number {
  const outcome = calculate(request, options);

  if (!outcome.ok) {
    throw new CalculationError(outcome.error);
  }

  return outcome.value;
}
