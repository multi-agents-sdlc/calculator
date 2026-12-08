import {
  ERROR_CODES,
  FIELDS,
  MESSAGES,
  SUPPORTED_OPERATORS,
} from './error-catalog.mjs';
import { CalculationError, fail } from './errors.mjs';
import { parseOperand } from './operands.mjs';

/**
 * Resultado de um cálculo, seguro para ser consumido pela interface.
 *
 * @typedef {(
 *   | { ok: true, result: number, code: null, message: null, field: null }
 *   | { ok: false, result: null, code: string, message: string, field: string | null }
 * )} CalculationOutcome
 */

/**
 * Valida o operador introduzido e devolve-o tal como é usado no cálculo.
 *
 * @param {unknown} rawOperator
 * @returns {string} operador suportado
 */
export function parseOperator(rawOperator) {
  const candidate = typeof rawOperator === 'string' ? rawOperator.trim() : '';

  if (!SUPPORTED_OPERATORS.includes(candidate)) {
    fail(ERROR_CODES.INVALID_OPERATOR, MESSAGES.invalidOperator(rawOperator), {
      field: FIELDS.OPERATOR,
    });
  }

  return candidate;
}

/**
 * Aplica o operador aos operandos já convertidos.
 *
 * @param {number} first
 * @param {number} second
 * @param {string} operator operador suportado
 * @returns {number}
 */
function applyOperator(first, second, operator) {
  /** @type {number} */
  let result;

  switch (operator) {
    case '+':
      result = first + second;
      break;
    case '-':
      result = first - second;
      break;
    case '*':
      result = first * second;
      break;
    case '/':
      if (second === 0) {
        fail(ERROR_CODES.DIVISION_BY_ZERO, MESSAGES.divisionByZero(), {
          field: FIELDS.SECOND_OPERAND,
        });
      }

      result = first / second;
      break;
    default:
      // Inalcançável: o operador é validado antes de chegar aqui. Mantém-se
      // como rede de segurança para que nenhuma exceção não tratada escape.
      fail(ERROR_CODES.INVALID_OPERATOR, MESSAGES.invalidOperator(operator), {
        field: FIELDS.OPERATOR,
      });
  }

  if (!Number.isFinite(result)) {
    fail(
      ERROR_CODES.RESULT_NOT_REPRESENTABLE,
      MESSAGES.resultNotRepresentable(),
    );
  }

  return result;
}

/**
 * Executa um cálculo a partir dos valores crus da interface.
 *
 * Este é o único ponto onde erros de domínio são convertidos em resultados
 * estruturados: nunca propaga exceções, nunca expõe stack trace nem tipo de
 * exceção, e devolve sempre o campo responsável pela falha (`firstOperand`,
 * `secondOperand`, `operator`) para a interface associar a mensagem ao
 * controlo correto.
 *
 * @param {{ firstOperand?: unknown, secondOperand?: unknown, operator?: unknown }} [input]
 * @returns {CalculationOutcome}
 */
export function calculate(input = {}) {
  try {
    const { firstOperand, secondOperand, operator } = input ?? {};

    const first = parseOperand(firstOperand, 'first');
    const second = parseOperand(secondOperand, 'second');
    const supportedOperator = parseOperator(operator);

    return {
      ok: true,
      result: applyOperator(first, second, supportedOperator),
      code: null,
      message: null,
      field: null,
    };
  } catch (error) {
    if (error instanceof CalculationError) {
      return {
        ok: false,
        result: null,
        code: error.code,
        message: error.message,
        field: error.field ?? null,
      };
    }

    // Qualquer falha inesperada é convertida numa mensagem genérica: nada de
    // detalhes internos chega ao utilizador e a aplicação continua em execução.
    return {
      ok: false,
      result: null,
      code: ERROR_CODES.RESULT_NOT_REPRESENTABLE,
      message: MESSAGES.resultNotRepresentable(),
      field: null,
    };
  }
}
