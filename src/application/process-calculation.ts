/**
 * Fronteira de erro de cada tentativa de cálculo.
 *
 * Contrato: estas funções **nunca lançam**. Qualquer falha esperada
 * (validação de entrada, operador inválido, divisão por zero) é convertida na
 * mensagem amigável correspondente do catálogo; falhas inesperadas são
 * registadas internamente (logger) e devolvidas como mensagem genérica.
 *
 * O estado é 100% local a cada chamada, pelo que um erro numa tentativa não
 * contamina as tentativas seguintes da mesma sessão.
 */

import { calculate } from "../domain/calculator.js";
import { isCalculationError, type CalculationErrorCode } from "../domain/errors.js";
import { GENERIC_ERROR_MESSAGE, messageForCode } from "../domain/messages.js";
import { parseInputLine, parseOperand, parseOperator, type CalculationInput } from "./parse.js";

/** Detalhe técnico só vai para o registo interno, nunca para o utilizador. */
export interface Logger {
  error(message: string, detail?: unknown): void;
}

export const silentLogger: Logger = {
  error: () => {
    /* sem destino de log configurado */
  },
};

export const consoleLogger: Logger = {
  error: (message, detail) => {
    // stderr: mantém a saída funcional do utilizador limpa.
    const suffix = detail instanceof Error ? ` ${detail.stack ?? detail.message}` : "";
    process.stderr.write(`[calculator] ${message}${suffix}\n`);
  },
};

export type OutcomeErrorCode = CalculationErrorCode | "UNEXPECTED";

export type Outcome =
  | { readonly status: "ok"; readonly value: number; readonly message: string }
  | { readonly status: "error"; readonly code: OutcomeErrorCode; readonly message: string };

/** Formata o resultado sem ruído de vírgula flutuante e sem `-0`. */
export function formatNumber(value: number): string {
  if (Number.isInteger(value)) {
    return String(value === 0 ? 0 : value);
  }
  return String(Number(value.toPrecision(12)));
}

/**
 * Traduz qualquer falha num `Outcome` seguro para apresentação.
 * Erros não mapeados são registados e substituídos por uma mensagem genérica.
 */
export function failureOutcome(error: unknown, logger: Logger = silentLogger): Outcome {
  if (isCalculationError(error)) {
    return { status: "error", code: error.code, message: messageForCode(error.code) };
  }

  logger.error("Falha inesperada ao processar a operação.", error);
  return { status: "error", code: "UNEXPECTED", message: GENERIC_ERROR_MESSAGE };
}

/** Processa operandos/operador já separados, aplicando a fronteira de erro. */
export function processCalculation(
  input: CalculationInput,
  logger: Logger = silentLogger,
): Outcome {
  try {
    const operator = parseOperator(input.operator);
    const left = parseOperand("esquerdo", input.left);
    const right = parseOperand("direito", input.right);
    const value = calculate(left, operator, right);
    return { status: "ok", value, message: formatNumber(value) };
  } catch (error) {
    return failureOutcome(error, logger);
  }
}

/** Processa uma linha de input completa (ex.: `2 + 3`), nunca lançando. */
export function handleInputLine(rawLine: string, logger: Logger = silentLogger): Outcome {
  try {
    return processCalculation(parseInputLine(rawLine), logger);
  } catch (error) {
    return failureOutcome(error, logger);
  }
}
