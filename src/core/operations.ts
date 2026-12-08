/**
 * Operações aritméticas do núcleo de cálculo.
 *
 * Cada operação recebe valores numéricos já validados e devolve o resultado
 * através da normalização decimal do núcleo, garantindo que a multiplicação de
 * decimais (`0.1 × 0.2`) não propaga artefactos de vírgula flutuante.
 */

import { DEFAULT_DECIMAL_PRECISION, normalizeDecimal } from "./decimal";
import { CalculationError } from "./errors";

/** Símbolos apresentados na interface. */
export type OperationSymbol = "+" | "-" | "×" | "÷";

export interface OperationDefinition {
  /** Símbolo canónico (o apresentado na interface). */
  readonly symbol: OperationSymbol;
  /** Nome da operação em português, usado em mensagens. */
  readonly name: string;
  /** Grafias alternativas aceites (teclado físico, integrações). */
  readonly aliases: readonly string[];
  /**
   * Aplica a operação a dois operandos já validados.
   *
   * @param precision casas decimais a preservar no resultado
   */
  readonly apply: (left: number, right: number, precision: number) => number;
}

/** Adição: `left + right`, normalizada. */
export const ADDITION: OperationDefinition = {
  symbol: "+",
  name: "adição",
  aliases: ["+", "plus"],
  apply: (left, right, precision) => normalizeDecimal(left + right, precision),
};

/** Subtração: `left - right`, normalizada. */
export const SUBTRACTION: OperationDefinition = {
  symbol: "-",
  name: "subtração",
  aliases: ["-", "minus"],
  apply: (left, right, precision) => normalizeDecimal(left - right, precision),
};

/**
 * Multiplicação: `left * right`, normalizada.
 *
 * Regra de sinal herdada da aritmética decimal:
 * `(-) × (-) = (+)`, `(-) × (+) = (-)`, qualquer operando `0` resulta em `0`.
 */
export const MULTIPLICATION: OperationDefinition = {
  symbol: "×",
  name: "multiplicação",
  aliases: ["×", "*", "x"],
  apply: (left, right, precision) => normalizeDecimal(left * right, precision),
};

/** Divisão: `left / right`, normalizada; divisor `0` é erro de domínio. */
export const DIVISION: OperationDefinition = {
  symbol: "÷",
  name: "divisão",
  aliases: ["÷", "/", ":"],
  apply: (left, right, precision) => {
    if (right === 0) {
      throw new CalculationError({
        code: "DIVISION_BY_ZERO",
        message: "Divisão por zero",
        operation: DIVISION.symbol,
      });
    }

    return normalizeDecimal(left / right, precision);
  },
};

/** Operações disponíveis, pela ordem em que a interface as apresenta. */
export const OPERATIONS: readonly OperationDefinition[] = [
  ADDITION,
  SUBTRACTION,
  MULTIPLICATION,
  DIVISION,
];

/** Procura uma operação pelo símbolo ou por uma grafia alternativa. */
export function findOperation(operation: string): OperationDefinition | undefined {
  const key = operation.trim().toLowerCase();

  return OPERATIONS.find(
    (candidate) =>
      candidate.symbol === key || candidate.aliases.some((alias) => alias.toLowerCase() === key),
  );
}

/** Devolve a operação pedida ou lança `UNKNOWN_OPERATION`. */
export function getOperation(operation: string): OperationDefinition {
  const found = findOperation(operation);

  if (!found) {
    throw new CalculationError({
      code: "UNKNOWN_OPERATION",
      message: `Operação inválida: "${operation}". Operações disponíveis: ${operationSymbols()}.`,
      operation,
    });
  }

  return found;
}

/** Lista de símbolos suportados, para mensagens e para a interface. */
export function operationSymbols(): string {
  return OPERATIONS.map((operation) => operation.symbol).join(" ");
}

/**
 * Aplica uma operação a dois operandos numéricos já validados.
 *
 * Função pura, sem normalização de input: quem lê texto do utilizador deve usar
 * `calculate`, que valida, resolve a operação e devolve um resultado seguro.
 */
export function operate(
  left: number,
  right: number,
  operation: string,
  precision: number = DEFAULT_DECIMAL_PRECISION,
): number {
  return getOperation(operation).apply(left, right, precision);
}

/** Multiplicação de conveniência, usada pela interface e pelos testes. */
export function multiply(
  left: number,
  right: number,
  precision: number = DEFAULT_DECIMAL_PRECISION,
): number {
  return MULTIPLICATION.apply(left, right, precision);
}
