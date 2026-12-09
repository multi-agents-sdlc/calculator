import { CalculatorError, DivisionByZeroError, InvalidExpressionError } from './errors.js';
import { formatNumber } from './format.js';
import { EXPRESSION_FORMAT, parseExpression } from './parser.js';
import { OPERATORS, applyOperator } from './operations.js';

/**
 * Ciclo interativo (REPL) da calculadora de consola.
 *
 * O ciclo é: escrever prompt → ler linha → interpretar → calcular → imprimir
 * → repetir. Nenhum erro de input termina a aplicação: apenas o comando de
 * saída ou o fim de entrada (EOF) o fazem, sempre com código de saída 0.
 *
 * O módulo não conhece `process.stdin`/`process.stdout`: recebe as linhas e a
 * função de escrita por parâmetro, o que o torna testável sem terminal.
 */

/** Prompt apresentado ao utilizador antes de cada linha. */
export const DEFAULT_PROMPT = '> ';

/** Comandos que terminam a aplicação (comparação case-insensitive). */
export const EXIT_COMMANDS = Object.freeze(['sair']);

/** Comandos que mostram a ajuda (comparação case-insensitive). */
export const HELP_COMMANDS = Object.freeze(['ajuda']);

/**
 * Resultado do processamento de uma linha: continuar o ciclo ou terminar.
 *
 * @typedef {'continue' | 'exit'} LineOutcome
 */

/** Texto de ajuda: formato aceite, operadores e comando de saída. */
export function helpText() {
  return [
    'Calculadora de consola',
    `Formato de entrada: ${EXPRESSION_FORMAT} (ex.: 2 + 3)`,
    `Operadores suportados: ${OPERATORS.join(' ')}`,
    'Números negativos e decimais são aceites (ex.: -5 + 2, 7.5 / 2).',
    `Comandos: "ajuda" mostra esta mensagem; "${EXIT_COMMANDS[0]}" termina a aplicação.`,
  ].join('\n');
}

/**
 * Interpreta e calcula uma expressão.
 *
 * @param {string} input
 * @returns {number}
 * @throws {InvalidExpressionError} input fora do formato aceite
 * @throws {DivisionByZeroError} divisão por zero
 */
export function evaluateExpression(input) {
  const { left, operator, right } = parseExpression(input);
  return applyOperator(operator, left, right);
}

/**
 * Processa uma linha lida do terminal, escrevendo o resultado ou a mensagem de
 * erro correspondente.
 *
 * @param {string} line
 * @param {(text: string) => void} write
 * @returns {LineOutcome}
 */
export function processLine(line, write) {
  const text = typeof line === 'string' ? line.trim() : '';

  if (text === '') {
    // Linha vazia: nada é calculado, nada é impresso, o prompt volta a aparecer.
    return 'continue';
  }

  const command = text.toLowerCase();

  if (EXIT_COMMANDS.includes(command)) {
    return 'exit';
  }

  if (HELP_COMMANDS.includes(command)) {
    write(`${helpText()}\n`);
    return 'continue';
  }

  try {
    write(`${formatNumber(evaluateExpression(text))}\n`);
  } catch (error) {
    if (error instanceof DivisionByZeroError) {
      write(`Erro: ${error.message}.\n`);
    } else if (error instanceof InvalidExpressionError) {
      write(`Erro: ${error.message}.\n`);
    } else if (error instanceof CalculatorError) {
      write(`Erro: ${error.message}.\n`);
    } else {
      // Falha inesperada (bug): propaga para o chamador em vez de a esconder.
      throw error;
    }
  }

  return 'continue';
}

/**
 * Executa o ciclo interativo até ao comando de saída ou EOF.
 *
 * @param {object} options
 * @param {AsyncIterable<string> | Iterable<string>} options.lines linhas de entrada
 * @param {(text: string) => void} options.write função de escrita (sem newline implícito)
 * @param {string} [options.prompt] prompt a apresentar (por omissão `"> "`)
 * @returns {Promise<number>} código de saída (sempre 0: saída limpa)
 */
export async function runRepl({ lines, write, prompt = DEFAULT_PROMPT }) {
  const iterator = lines[Symbol.asyncIterator]();

  for (;;) {
    write(prompt);

    const { value, done } = await iterator.next();
    if (done) {
      return 0;
    }

    if (processLine(value, write) === 'exit') {
      return 0;
    }
  }
}
