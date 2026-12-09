/**
 * Parser do formato de entrada da calculadora de consola.
 *
 * Formato aceite: `<número> <operador> <número>`
 *
 * Regras (contrato):
 * - Operadores aceites: `+`, `-`, `*`, `/`.
 * - Operandos: inteiros, decimais e negativos, com `.` como separador decimal
 *   (ex.: `2`, `7.5`, `.5`, `-5`, `+3`).
 * - Espaços em torno dos operandos e do operador são opcionais; sequências de
 *   espaços (espaços, tabs, novas linhas) funcionam como um único separador.
 * - O sinal tem de estar colado ao número: `-5 + 2` é válido, `- 5 + 2` não é.
 * - Expressões com parêntesis ou várias operações encadeadas estão fora de âmbito.
 *
 * Este módulo apenas interpreta texto: não executa o cálculo, não formata nem
 * imprime resultados e não lê da consola.
 */

/** Operadores suportados pela calculadora. */
export const SUPPORTED_OPERATORS = ['+', '-', '*', '/'] as const;

/** Operador aritmético aceite pelo parser. */
export type Operator = (typeof SUPPORTED_OPERATORS)[number];

/** Separador decimal aceite nos operandos (consistente com o ambiente de consola). */
export const DECIMAL_SEPARATOR = '.';

/** Descrição legível do formato esperado, reutilizável em mensagens de erro. */
export const EXPRESSION_FORMAT = '<número> <operador> <número>';

/** Número de tokens de uma expressão válida: operando, operador, operando. */
export const EXPECTED_TOKEN_COUNT = 3;

const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;
const TOKEN_SEPARATOR_PATTERN = /\s+/;
const OPERATOR_SET: ReadonlySet<string> = new Set(SUPPORTED_OPERATORS);

/** Operando já convertido para número. */
export type Operand = number;

/** Estrutura interpretada de uma expressão válida. */
export interface ParsedExpression {
  readonly leftOperand: Operand;
  readonly operator: Operator;
  readonly rightOperand: Operand;
}

/** Códigos de erro estáveis, identificáveis por quem consome o parser. */
export type ParseErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_TOKEN_COUNT'
  | 'UNKNOWN_OPERATOR'
  | 'INVALID_OPERAND';

interface ParseErrorBase {
  /** Mensagem pronta a mostrar ao utilizador, indicando o formato esperado. */
  readonly message: string;
  /** Texto original recebido (sem normalização). */
  readonly input: string;
}

/** Entrada vazia ou apenas com espaços. */
export interface EmptyInputError extends ParseErrorBase {
  readonly code: 'EMPTY_INPUT';
}

/** Número de tokens diferente de três (operandos em falta ou tokens a mais). */
export interface InvalidTokenCountError extends ParseErrorBase {
  readonly code: 'INVALID_TOKEN_COUNT';
  readonly expectedTokenCount: typeof EXPECTED_TOKEN_COUNT;
  readonly actualTokenCount: number;
}

/** Segundo token não é um dos operadores suportados. */
export interface UnknownOperatorError extends ParseErrorBase {
  readonly code: 'UNKNOWN_OPERATOR';
  readonly token: string;
  readonly supportedOperators: readonly Operator[];
}

/** Um dos operandos não é um número válido segundo o formato aceite. */
export interface InvalidOperandError extends ParseErrorBase {
  readonly code: 'INVALID_OPERAND';
  readonly operand: 'left' | 'right';
  readonly token: string;
}

/** União discriminada (`code`) de todas as falhas de parsing. */
export type ParseError =
  | EmptyInputError
  | InvalidTokenCountError
  | UnknownOperatorError
  | InvalidOperandError;

/** Contrato de sucesso. */
export interface ParseSuccess {
  readonly ok: true;
  readonly expression: ParsedExpression;
}

/** Contrato de erro: nunca transporta estrutura interpretada. */
export interface ParseFailure {
  readonly ok: false;
  readonly error: ParseError;
}

export type ParseResult = ParseSuccess | ParseFailure;

/** Estreita um resultado de parsing para o caso de sucesso. */
export function isParseSuccess(result: ParseResult): result is ParseSuccess {
  return result.ok;
}

/** Estreita um resultado de parsing para o caso de erro. */
export function isParseFailure(result: ParseResult): result is ParseFailure {
  return !result.ok;
}

/** Verifica se um token é um operador suportado. */
export function isSupportedOperator(token: string): token is Operator {
  return OPERATOR_SET.has(token);
}

function toOperand(token: string): Operand | null {
  if (!NUMBER_PATTERN.test(token)) {
    return null;
  }

  const value = Number(token);
  return Number.isFinite(value) ? value : null;
}

function emptyInputFailure(input: string): ParseFailure {
  return {
    ok: false,
    error: {
      code: 'EMPTY_INPUT',
      input,
      message: `Introduz uma expressão no formato ${EXPRESSION_FORMAT}.`,
    },
  };
}

function invalidTokenCountFailure(input: string, actualTokenCount: number): ParseFailure {
  return {
    ok: false,
    error: {
      code: 'INVALID_TOKEN_COUNT',
      input,
      expectedTokenCount: EXPECTED_TOKEN_COUNT,
      actualTokenCount,
      message: `Formato inválido: esperava ${EXPECTED_TOKEN_COUNT} elementos (${EXPRESSION_FORMAT}) e recebi ${actualTokenCount}.`,
    },
  };
}

function unknownOperatorFailure(input: string, token: string): ParseFailure {
  return {
    ok: false,
    error: {
      code: 'UNKNOWN_OPERATOR',
      input,
      token,
      supportedOperators: SUPPORTED_OPERATORS,
      message: `Operador desconhecido: "${token}". Operadores suportados: ${SUPPORTED_OPERATORS.join(' ')}. Formato esperado: ${EXPRESSION_FORMAT}.`,
    },
  };
}

function invalidOperandFailure(
  input: string,
  operand: 'left' | 'right',
  token: string,
): ParseFailure {
  const label = operand === 'left' ? 'esquerdo' : 'direito';

  return {
    ok: false,
    error: {
      code: 'INVALID_OPERAND',
      input,
      operand,
      token,
      message: `Operando ${label} inválido: "${token}". Formato esperado: ${EXPRESSION_FORMAT}, com números inteiros, decimais ou negativos (separador decimal "${DECIMAL_SEPARATOR}").`,
    },
  };
}

/**
 * Interpreta uma expressão no formato `<número> <operador> <número>`.
 *
 * A ordem de validação é determinística e documentada:
 * 1. entrada vazia → `EMPTY_INPUT`;
 * 2. número de tokens diferente de três → `INVALID_TOKEN_COUNT`;
 * 3. operador não suportado → `UNKNOWN_OPERATOR`;
 * 4. operando não numérico → `INVALID_OPERAND` (com o lado identificado).
 *
 * @param input texto introduzido pelo utilizador, tal como recebido.
 * @returns a estrutura interpretada (`ok: true`) ou um erro tipado (`ok: false`).
 */
export function parseExpression(input: string): ParseResult {
  const raw = typeof input === 'string' ? input : '';
  const trimmed = raw.trim();

  if (trimmed.length === 0) {
    return emptyInputFailure(raw);
  }

  const tokens = trimmed.split(TOKEN_SEPARATOR_PATTERN);

  if (tokens.length !== EXPECTED_TOKEN_COUNT) {
    return invalidTokenCountFailure(raw, tokens.length);
  }

  // Comprimento validado acima: cada posição é um token garantido.
  const [leftToken, operatorToken, rightToken] = tokens as [string, string, string];

  if (!isSupportedOperator(operatorToken)) {
    return unknownOperatorFailure(raw, operatorToken);
  }

  const leftOperand = toOperand(leftToken);
  if (leftOperand === null) {
    return invalidOperandFailure(raw, 'left', leftToken);
  }

  const rightOperand = toOperand(rightToken);
  if (rightOperand === null) {
    return invalidOperandFailure(raw, 'right', rightToken);
  }

  return {
    ok: true,
    expression: {
      leftOperand,
      operator: operatorToken,
      rightOperand,
    },
  };
}
