#!/usr/bin/env node
/**
 * Ponto de entrada da calculadora.
 *
 * A execução termina apenas quando o utilizador pede para sair ou a entrada
 * fecha; erros de validação não terminam o processo.
 */

import { runRepl } from './repl.js';

await runRepl();
