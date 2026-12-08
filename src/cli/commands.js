/**
 * Reconhecimento dos comandos de sessão.
 *
 * A sessão só precisa de distinguir três intenções: encerrar, pedir ajuda e
 * executar um cálculo. O significado dos operandos do cálculo é responsabilidade
 * do handler injectado (ver `src/application/evaluate.js`).
 */

/** @typedef {'empty' | 'exit' | 'help' | 'calculation'} CommandType */

export const COMMAND_TYPES = Object.freeze(
  /** @type {Record<string, CommandType>} */ ({
    EMPTY: 'empty',
    EXIT: 'exit',
    HELP: 'help',
    CALCULATION: 'calculation',
  }),
);

/** Comandos que encerram a sessão de forma controlada. */
export const EXIT_COMMANDS = Object.freeze(['sair', 'exit', 'quit']);

/** Comandos que mostram o menu de ajuda. */
export const HELP_COMMANDS = Object.freeze(['ajuda', 'help', '?']);

/**
 * Normaliza a linha lida do terminal.
 *
 * @param {unknown} raw
 * @returns {string}
 */
export function normalizeInput(raw) {
  return typeof raw === 'string' ? raw.trim() : '';
}

/**
 * Classifica uma linha submetida pelo utilizador.
 *
 * @param {unknown} raw
 * @returns {{ type: CommandType, name?: string, args?: string[], input?: string }}
 */
export function parseCommand(raw) {
  const input = normalizeInput(raw);

  if (input === '') {
    return { type: COMMAND_TYPES.EMPTY };
  }

  const [first, ...rest] = input.split(/\s+/);
  const name = first.toLowerCase();

  if (EXIT_COMMANDS.includes(name)) {
    return { type: COMMAND_TYPES.EXIT, name, input };
  }

  if (HELP_COMMANDS.includes(name)) {
    return { type: COMMAND_TYPES.HELP, name, input };
  }

  return { type: COMMAND_TYPES.CALCULATION, name, args: rest, input };
}
