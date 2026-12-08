import { createCalculator } from '../domain/calculator.js';
import { CalculatorError, InvalidExpressionError } from '../domain/errors.js';

const EXIT_COMMANDS = Object.freeze(['sair', 'exit', 'quit']);
const HELP_COMMANDS = Object.freeze(['ajuda', 'help', '?']);

const EXIT_COMMAND_SET = new Set(EXIT_COMMANDS);
const HELP_COMMAND_SET = new Set(HELP_COMMANDS);

/** `<número> <operador> <número>`, com espaços opcionais. */
const EXPRESSION_PATTERN = /^([+-]?\d+(?:[.,]\d+)?)\s*([+\-*/xX×÷])\s*([+-]?\d+(?:[.,]\d+)?)$/;

const HELP_TEXT = [
  'Calculadora — menu principal',
  '',
  'Sintaxe: <número> <operador> <número>    (ex.: 2 + 3)',
  '',
  'Operadores disponíveis:',
  '  +            soma            ex.: 2 + 3',
  '  -            subtração       ex.: 7 - 4',
  '  * ou x       multiplicação   ex.: 6 * 5',
  '  / ou ÷       divisão         ex.: 8 / 2',
  '',
  'Comandos:',
  '  ajuda, help  mostra este menu',
  `  ${EXIT_COMMANDS.join(', ')}  encerra a sessão`,
].join('\n');

/**
 * Processador de comandos por omissão.
 *
 * Responsabilidades delegadas a este módulo (fora do loop de sessão): parsing
 * da expressão, formatação do resultado e reconhecimento do comando de
 * encerramento.
 *
 * @param {{ calculator?: { compute: (operator: string, left: number, right: number) => number } }} [deps]
 */
export function createCommandProcessor({ calculator = createCalculator() } = {}) {
  return {
    helpText() {
      return HELP_TEXT;
    },

    isExitCommand(input) {
      return EXIT_COMMAND_SET.has(String(input).trim().toLowerCase());
    },

    isHelpCommand(input) {
      return HELP_COMMAND_SET.has(String(input).trim().toLowerCase());
    },

    /**
     * @param {string} input
     * @returns {string} apresentação do resultado, ex.: `2 + 3 = 5`
     */
    evaluate(input) {
      const trimmed = String(input).trim();
      const match = EXPRESSION_PATTERN.exec(trimmed);
      if (match === null) {
        throw new InvalidExpressionError(trimmed);
      }

      const [, leftRaw, operator, rightRaw] = match;
      const left = parseNumber(leftRaw);
      const right = parseNumber(rightRaw);
      const value = calculator.compute(operator, left, right);

      return `${formatNumber(left)} ${operator} ${formatNumber(right)} = ${formatNumber(value)}`;
    },

    /**
     * @param {unknown} error
     * @returns {string}
     */
    formatError(error) {
      if (error instanceof CalculatorError) {
        return `Erro: ${error.message}`;
      }
      const detail = error instanceof Error ? error.message : String(error);
      return `Erro inesperado: ${detail}. A sessão continua ativa.`;
    },

    farewellText() {
      return 'Sessão terminada. Até à próxima!';
    },
  };
}

/**
 * @param {string} raw
 * @returns {number}
 */
function parseNumber(raw) {
  return Number.parseFloat(raw.replace(',', '.'));
}

/**
 * @param {number} value
 * @returns {string}
 */
function formatNumber(value) {
  if (!Number.isFinite(value)) return String(value);
  const rounded = Number(value.toPrecision(12));
  return String(rounded);
}
