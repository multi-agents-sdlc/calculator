/**
 * Contrato de erros do domínio da calculadora.
 *
 * Todos os erros previsíveis (entrada inválida, operador desconhecido,
 * sintaxe inválida e divisão por zero) são representados por
 * {@link CalculatorError}, que nunca expõe stack traces ao chamador.
 */

/** Lista fechada de operadores binários suportados pelo domínio. */
export const SUPPORTED_OPERATORS = ['+', '-', '*', '/'] as const;

export type SupportedOperator = (typeof SUPPORTED_OPERATORS)[number];

/** Texto apresentado ao utilizador com os operadores válidos: `+ - * /`. */
export const SUPPORTED_OPERATORS_TEXT = SUPPORTED_OPERATORS.join(' ');

export type CalculatorErrorCode =
  | 'INVALID_NUMBER'
  | 'UNKNOWN_OPERATOR'
  | 'SYNTAX_ERROR'
  | 'DIVISION_BY_ZERO'
  | 'INTERNAL_ERROR';

/** Payload estável de erro, seguro para transporte até à camada de apresentação. */
export interface CalculatorErrorPayload {
  readonly code: CalculatorErrorCode;
  /** Mensagem pronta a mostrar ao utilizador (português). */
  readonly message: string;
  /** Índice (0-based) do caractere que originou o erro, quando aplicável. */
  readonly position: number | null;
  /** Símbolo que originou o erro (ex.: `$`), quando aplicável. */
  readonly symbol: string | null;
}

export const INVALID_NUMBER_MESSAGE = 'Entrada inválida: introduza apenas números';
export const DIVISION_BY_ZERO_MESSAGE = 'Erro: divisão por zero não é permitida';
export const EMPTY_EXPRESSION_MESSAGE =
  'Sintaxe inválida: a expressão está vazia. Introduza uma operação, por exemplo 7 + 3';
export const INTERNAL_ERROR_MESSAGE = 'Erro interno: não foi possível processar a expressão';
export const UNSUPPORTED_UNARY_MESSAGE =
  'Expressões com sinal unário não são suportadas; cada operador precisa de dois operandos';

export function unknownOperatorMessage(symbol: string): string {
  return `Operador inválido: '${symbol}' não é suportado. Operadores válidos: ${SUPPORTED_OPERATORS_TEXT}`;
}

export function isSupportedOperator(char: string): char is SupportedOperator {
  return (SUPPORTED_OPERATORS as readonly string[]).includes(char);
}

export interface CalculatorErrorDetails {
  readonly position?: number | null;
  readonly symbol?: string | null;
}

export class CalculatorError extends Error {
  readonly code: CalculatorErrorCode;
  readonly position: number | null;
  readonly symbol: string | null;

  constructor(code: CalculatorErrorCode, message: string, details: CalculatorErrorDetails = {}) {
    super(message);
    this.name = 'CalculatorError';
    this.code = code;
    this.position = details.position ?? null;
    this.symbol = details.symbol ?? null;
  }

  /** Converte o erro num payload serializável e sem detalhes internos. */
  toPayload(): CalculatorErrorPayload {
    return {
      code: this.code,
      message: this.message,
      position: this.position,
      symbol: this.symbol,
    };
  }
}

/** Erro de sintaxe controlado (operando em falta, operador duplicado, ...). */
export function syntaxError(
  message: string,
  details: CalculatorErrorDetails = {},
): CalculatorError {
  return new CalculatorError('SYNTAX_ERROR', message, details);
}

export function missingOperandBefore(operator: string, position: number): CalculatorError {
  const message = `Sintaxe inválida: operando em falta antes do operador '${operator}' (posição ${position}). ${UNSUPPORTED_UNARY_MESSAGE}`;
  return syntaxError(message, { position, symbol: operator });
}

export function missingOperandAfter(operator: string, position: number): CalculatorError {
  const message = `Sintaxe inválida: operando em falta após o operador '${operator}' (posição ${position})`;
  return syntaxError(message, { position, symbol: operator });
}

export function unexpectedOperator(operator: string, position: number): CalculatorError {
  const message = `Sintaxe inválida: operador '${operator}' em posição inválida (posição ${position}). Esperava um número antes dele`;
  return syntaxError(message, { position, symbol: operator });
}

export function missingOperator(left: string, right: string, position: number): CalculatorError {
  const message = `Sintaxe inválida: operador em falta entre '${left}' e '${right}' (posição ${position})`;
  return syntaxError(message, { position });
}
