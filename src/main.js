#!/usr/bin/env node
/**
 * Ponto de entrada da calculadora em terminal.
 *
 * Responsabilidade desta tarefa: arrancar a aplicação e apresentar o menu
 * principal de operações. A leitura de comandos, a execução de cálculos e a
 * gestão da sessão interactiva são tratadas nas tarefas seguintes.
 */

import { pathToFileURL } from 'node:url';
import { createMenuRenderer } from './menu.js';

/**
 * Arranca a aplicação e apresenta o menu principal.
 *
 * A escrita é injectável para permitir testar o arranque sem tocar na saída
 * padrão real. Termina com código de sucesso (0) e nunca lança stack trace
 * por comportamento normal.
 *
 * @param {{ write?: (chunk: string) => void }} [options]
 * @returns {number} código de saída do processo
 */
export function startSession({ write = (chunk) => process.stdout.write(chunk) } = {}) {
  createMenuRenderer(write).print();
  return 0;
}

const isEntryPoint = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntryPoint) {
  process.exitCode = startSession();
}
