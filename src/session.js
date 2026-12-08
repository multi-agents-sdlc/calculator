import { evaluate, formatNumber } from './calculator.js';
import { CalculatorError } from './errors.js';
import { formatMenu } from './menu.js';
import { OPERATIONS } from './operations.js';
import { parseInput } from './parser.js';

/** Mensagem apresentada quando a sessão termina. */
export const FAREWELL_MESSAGE = 'Até breve! A sessão terminou.';

/** Mensagem apresentada quando a linha submetida é vazia. */
export const EMPTY_INPUT_MESSAGE =
  'Entrada vazia. Introduza um comando (use "ajuda" para ver o menu).';

/**
 * Sessão de terminal independente de I/O.
 *
 * Toda a decisão de apresentação vive aqui, sem `readline` nem `process`,
 * para poder ser testada com um simples coletor de linhas. O binário em
 * `src/cli.js` apenas liga stdin/stdout a esta sessão.
 *
 * @param {{
 *   write?: (line?: string) => void,
 *   operations?: ReadonlyArray<object>,
 * }} [options]
 */
export function createSession({ write = () => {}, operations = OPERATIONS } = {}) {
  let active = true;

  /** Escreve o menu principal. */
  function printMenu() {
    write(formatMenu(operations));
  }

  /**
   * Processa uma linha submetida pelo utilizador.
   *
   * @param {string} line
   * @returns {'continue' | 'exit'} Estado da sessão após a linha.
   */
  function handleLine(line) {
    if (!active) {
      return 'exit';
    }

    const parsed = parseInput(line);

    switch (parsed.type) {
      case 'empty':
        write(EMPTY_INPUT_MESSAGE);
        return 'continue';

      case 'help':
        printMenu();
        return 'continue';

      case 'exit':
        write(FAREWELL_MESSAGE);
        active = false;
        return 'exit';

      case 'unknown':
        write(`Comando desconhecido: "${parsed.command}". Use "ajuda" para ver o menu.`);
        return 'continue';

      case 'invalid':
        write(`${parsed.reason} Use "ajuda" para ver o menu.`);
        return 'continue';

      case 'invalidArity':
        write(
          `Número de operandos inválido para "${parsed.operation.name}": esperados ${parsed.expected}, ` +
            `recebidos ${parsed.provided}. Sintaxe: ${parsed.operation.name} ${parsed.operation.syntax}.`,
        );
        return 'continue';

      case 'invalidOperand':
        write(
          `Operando inválido: "${parsed.operand}". Use apenas números (ex.: 2, -3.5, 0,25). ` +
            `Sintaxe: ${parsed.operation.name} ${parsed.operation.syntax}.`,
        );
        return 'continue';

      case 'operation': {
        try {
          const result = evaluate(parsed.operation, parsed.operands);
          write(`= ${formatNumber(result)}`);
        } catch (error) {
          if (!(error instanceof CalculatorError)) {
            throw error;
          }
          write(`Erro: ${error.message}`);
        }
        return 'continue';
      }

      default:
        write('Não foi possível interpretar o comando. Use "ajuda" para ver o menu.');
        return 'continue';
    }
  }

  /** Apresenta o menu inicial. */
  function start() {
    printMenu();
  }

  /**
   * Encerra a sessão por fim de input (EOF / Ctrl-D), sem duplicar a
   * mensagem de despedida caso o utilizador já tenha usado o comando.
   *
   * @returns {'exit'}
   */
  function endOfInput() {
    if (active) {
      write(FAREWELL_MESSAGE);
      active = false;
    }
    return 'exit';
  }

  return {
    start,
    handleLine,
    endOfInput,
    isActive: () => active,
  };
}
