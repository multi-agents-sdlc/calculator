/**
 * Ciclo de vida da sessão interativa da calculadora (ler -> avaliar -> responder).
 *
 * Este módulo **não** sabe fazer parsing nem conhece o comando de encerramento:
 * essas responsabilidades são delegadas no `CommandProcessor` injectado. Aqui
 * apenas se controla o ciclo de vida da sessão:
 *
 *  - apresenta o menu/ajuda no arranque;
 *  - lê uma linha, avalia e apresenta o resultado;
 *  - regressa ao estado de espera após cada cálculo (N cálculos consecutivos);
 *  - informa entradas vazias sem executar nada;
 *  - reporta erros sem interromper o loop;
 *  - termina de forma controlada (comando de encerramento ou fim de input) com
 *    código de saída 0 e mensagem de despedida.
 */

/** Prompt apresentado ao utilizador antes de cada leitura. */
export const INPUT_PROMPT = '> ';

/** Mensagem para entradas vazias (ou apenas espaços). */
export const EMPTY_INPUT_MESSAGE =
  'Entrada vazia. Introduza um comando (ex.: "2 + 3") ou "sair" para terminar.';

/** Motivos de fim de sessão. */
export const EXIT_REASON = Object.freeze({
  EXIT_COMMAND: 'exit-command',
  END_OF_INPUT: 'end-of-input',
});

/**
 * @typedef {Object} SessionIo
 * @property {(text: string) => void} [write] Escrita sem newline (prompt).
 * @property {(text: string) => void} writeLine Escrita de uma linha.
 * @property {() => Promise<string | null | undefined>} readLine
 *   Resolve com a linha lida, ou `null`/`undefined` no fim do input (EOF).
 * @property {() => void} [close] Liberta recursos do terminal.
 */

/**
 * Contrato do processador de comandos (implementado pela subtask de parsing).
 *
 * @typedef {Object} CommandProcessor
 * @property {() => string} helpText Menu/ajuda com operações, sintaxe e comando de encerramento.
 * @property {(input: string) => boolean} isExitCommand
 * @property {(input: string) => boolean} [isHelpCommand] Opcional: repetir a ajuda.
 * @property {(input: string) => string | Promise<string>} evaluate
 *   Devolve a apresentação do resultado; lança em caso de entrada/execução inválida.
 * @property {(error: unknown) => string} [formatError] Mensagem de erro para o terminal.
 * @property {() => string} farewellText Mensagem de despedida no fim da sessão.
 */

/**
 * @typedef {Object} SessionResult
 * @property {0} exitCode Código de saída do processo (sempre 0 em saída controlada).
 * @property {'exit-command' | 'end-of-input'} exitReason
 * @property {number} commands Nº de submissões lidas (inclui vazias).
 * @property {number} calculations Nº de cálculos avaliados com sucesso.
 * @property {number} errors Nº de erros reportados sem terminar a sessão.
 */

/**
 * Corre uma sessão interativa até ao comando de encerramento ou fim de input.
 *
 * @param {{ io: SessionIo, processor: CommandProcessor, prompt?: string }} params
 * @returns {Promise<SessionResult>}
 */
export async function runSession({ io, processor, prompt = INPUT_PROMPT }) {
  if (!io || typeof io.readLine !== 'function' || typeof io.writeLine !== 'function') {
    throw new TypeError('runSession requer um `io` com readLine() e writeLine().');
  }
  if (!processor || typeof processor.evaluate !== 'function' || typeof processor.helpText !== 'function') {
    throw new TypeError('runSession requer um `processor` com helpText() e evaluate().');
  }

  const writeLine = (text) => io.writeLine(String(text));
  const canWritePrompt = typeof io.write === 'function';
  const writePrompt = (text) => {
    if (canWritePrompt) io.write(text);
  };

  let commands = 0;
  let calculations = 0;
  let errors = 0;
  let exitReason = EXIT_REASON.END_OF_INPUT;

  // 1) Arranque: menu/ajuda com operações, sintaxe e comando de encerramento.
  writeLine(processor.helpText());

  // 2) Estado de espera: repete indefinidamente até saída controlada.
  for (;;) {
    writePrompt(prompt);

    let line;
    try {
      line = await io.readLine();
    } catch (error) {
      // Falha inesperada do canal de input: encerra a sessão de forma controlada.
      errors += 1;
      writeLine(formatError(processor, error));
      exitReason = EXIT_REASON.END_OF_INPUT;
      break;
    }

    // Fim do input (EOF / stdin fechado): saída limpa sem bloqueio pendente.
    if (line === null || line === undefined) {
      exitReason = EXIT_REASON.END_OF_INPUT;
      break;
    }

    const input = String(line).trim();
    commands += 1;

    // 3) Entrada vazia: não executa cálculo, informa e continua à espera.
    if (input.length === 0) {
      writeLine(EMPTY_INPUT_MESSAGE);
      continue;
    }

    // 4) Encerramento (delegado ao processador).
    if (isTrue(processor.isExitCommand, input)) {
      exitReason = EXIT_REASON.EXIT_COMMAND;
      break;
    }

    // 5) Ajuda: repete o menu sem contar como cálculo.
    if (isTrue(processor.isHelpCommand, input)) {
      writeLine(processor.helpText());
      continue;
    }

    // 6) Cálculo: apresenta resultado e volta ao estado de espera. Qualquer erro
    //    é reportado e a sessão permanece ativa.
    try {
      const result = await processor.evaluate(input);
      writeLine(result);
      calculations += 1;
    } catch (error) {
      errors += 1;
      writeLine(formatError(processor, error));
    }
  }

  // 7) Despedida antes de devolver o controlo (código de saída 0).
  writeLine(processor.farewellText());

  return {
    exitCode: 0,
    exitReason,
    commands,
    calculations,
    errors,
  };
}

/**
 * @param {((input: string) => boolean) | undefined} predicate
 * @param {string} input
 * @returns {boolean}
 */
function isTrue(predicate, input) {
  if (typeof predicate !== 'function') return false;
  return predicate(input) === true;
}

/**
 * @param {CommandProcessor} processor
 * @param {unknown} error
 * @returns {string}
 */
function formatError(processor, error) {
  if (typeof processor.formatError === 'function') {
    try {
      return String(processor.formatError(error));
    } catch {
      // Falha ao formatar: cai para a mensagem genérica abaixo.
    }
  }
  const detail = error instanceof Error ? error.message : String(error);
  return `Erro: ${detail}`;
}
