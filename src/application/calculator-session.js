import { createInMemoryHistoryRepository } from './history-repository.js';
import { runHistoryCommand } from './history-command.js';
import { evaluateExpression } from '../domain/evaluator.js';
import { DivisionByZeroError, InvalidExpressionError } from '../domain/errors.js';

export const HELP_LINES = Object.freeze([
  'Comandos disponíveis:',
  '  <expressão>   Avalia a expressão (ex.: 2+3).',
  '  history       Mostra os 20 cálculos mais recentes da sessão.',
  '  history N     Mostra os N cálculos mais recentes da sessão.',
  '  help          Mostra esta ajuda.',
  '  exit, quit    Termina a sessão.'
]);

const COMMAND_NAME = /^[a-zA-Z]+$/;

/**
 * Cria a sessão interativa da calculadora.
 *
 * O repositório de histórico é instanciado exactamente uma vez por sessão e é
 * o único ponto de acesso partilhado entre o fluxo de avaliação e o comando
 * `history`. Como vive apenas em memória, uma nova sessão (novo processo)
 * começa sempre com o histórico vazio.
 *
 * @param {object} [options]
 * @param {ReturnType<typeof createInMemoryHistoryRepository>} [options.historyRepository]
 * @param {(expression: string) => string} [options.evaluate]
 */
export function createCalculatorSession({
  historyRepository = createInMemoryHistoryRepository(),
  evaluate = evaluateExpression
} = {}) {
  return {
    /** Repositório partilhado da sessão (fonte única de verdade do histórico). */
    historyRepository,

    /**
     * Processa uma linha submetida pelo utilizador.
     *
     * Os comandos de consulta (`history`, `history N`, `help`) e as submissões
     * com erro nunca são registados no histórico.
     *
     * @param {string} input
     * @returns {{ output: string[], exitCode: number, shouldExit?: boolean }}
     */
    execute(input) {
      const trimmed = typeof input === 'string' ? input.trim() : '';
      if (trimmed === '') {
        return { output: [], exitCode: 0 };
      }

      const [firstToken, ...args] = trimmed.split(/\s+/);

      if (COMMAND_NAME.test(firstToken)) {
        return executeCommand(firstToken.toLowerCase(), args, historyRepository);
      }

      return evaluateAndRecord(trimmed, historyRepository, evaluate);
    }
  };
}

function executeCommand(command, args, historyRepository) {
  switch (command) {
    case 'history':
      return runHistoryCommand(historyRepository, args);
    case 'help':
      return { output: [...HELP_LINES], exitCode: 0 };
    case 'exit':
    case 'quit':
      return { output: [], exitCode: 0, shouldExit: true };
    default:
      return {
        output: [`Comando desconhecido: ${command}. Escreve "help" para ver os comandos disponíveis.`],
        exitCode: 1
      };
  }
}

function evaluateAndRecord(expression, historyRepository, evaluate) {
  let result;
  try {
    result = evaluate(expression);
  } catch (error) {
    if (error instanceof InvalidExpressionError || error instanceof DivisionByZeroError) {
      // O histórico existente fica intacto e não é adicionada qualquer entrada.
      return { output: [`Erro: ${error.message}`], exitCode: 1 };
    }
    throw error;
  }

  const entry = historyRepository.add(expression, result);
  return { output: [result], exitCode: 0, entry };
}
