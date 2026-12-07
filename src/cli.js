#!/usr/bin/env node
/**
 * Ponto de entrada do terminal: liga o stdin/stdout à sessão de cálculo.
 */

import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

import { DEFAULT_HISTORY_LIMIT } from './history.js';
import { createSession } from './session.js';

/**
 * @param {object} [options]
 * @param {NodeJS.ReadableStream & { isTTY?: boolean }} [options.input]
 * @param {NodeJS.WritableStream} [options.output]
 * @param {ReturnType<typeof createSession>} [options.session]
 * @param {string} [options.prompt]
 * @returns {Promise<void>} resolvida quando o terminal fecha
 */
export function runCli({ input = process.stdin, output = process.stdout, session = createSession(), prompt = '> ' } = {}) {
  const interactive = Boolean(input.isTTY);

  return new Promise((resolve) => {
    const rl = createInterface({ input, output, terminal: interactive });
    let finished = false;

    const finish = () => {
      if (finished) {
        return;
      }
      finished = true;
      rl.close();
    };

    if (interactive) {
      rl.setPrompt(prompt);
      rl.prompt();
    }

    rl.on('line', (line) => {
      if (finished) {
        return;
      }

      const outcome = session.handle(line);
      if (outcome.output !== '') {
        output.write(`${outcome.output}\n`);
      }

      if (outcome.kind === 'quit') {
        finish();
        return;
      }

      if (interactive) {
        rl.prompt();
      }
    });

    rl.on('close', () => {
      if (!finished && interactive) {
        output.write('\n');
      }
      finished = true;
      resolve();
    });
  });
}

/**
 * @param {NodeJS.ProcessEnv} env
 * @returns {number}
 */
function resolveHistoryLimit(env) {
  const parsed = Number.parseInt(env.HISTORY_LIMIT ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : DEFAULT_HISTORY_LIMIT;
}

const isDirectRun = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  await runCli({ session: createSession({ historyLimit: resolveHistoryLimit(process.env) }) });
}
