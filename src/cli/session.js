/**
 * Sessão interativa da calculadora.
 *
 * A sessão recebe linhas já lidas do terminal e escreve a resposta num
 * `output` injetável, o que mantém o ciclo de interação testável sem spawn de
 * processos. O ciclo de vida (readline, EOF, código de saída) vive em `run.js`.
 */

import { calculate, DomainError } from '../domain/calculator.js';
import { parseCommand } from './parser.js';
import {
  EMPTY_INPUT,
  FAREWELL,
  MENU,
  PROMPT,
  UNEXPECTED_ERROR,
  WELCOME,
  describeError,
  describeInvalid,
  describeResult,
} from './messages.js';

export class CalculatorSession {
  /**
   * @param {object} [options]
   * @param {{ write: (chunk: string) => unknown }} [options.output] destino da saída
   * @param {boolean} [options.interactive] escreve o prompt antes de cada leitura
   * @param {(operation: string, operands: number[]) => number} [options.calculation] cálculo injetável
   */
  constructor({ output = process.stdout, interactive = false, calculation = calculate } = {}) {
    this.output = output;
    this.interactive = interactive;
    this.calculation = calculation;
    /** @type {boolean} sessão a aceitar comandos */
    this.active = false;
    /** @type {number | null} código de saída pretendido, definido no encerramento */
    this.exitCode = null;
    /** @type {number[]} resultados produzidos, por ordem de submissão */
    this.results = [];
  }

  /**
   * @param {string} text
   */
  writeLine(text = '') {
    this.output.write(`${text}\n`);
  }

  writePrompt() {
    if (this.interactive) {
      this.output.write(PROMPT);
    }
  }

  /**
   * Apresenta a mensagem de boas-vindas e o menu com a sintaxe e o comando de
   * encerramento.
   *
   * @returns {this}
   */
  start() {
    this.active = true;
    this.writeLine(WELCOME);
    this.writeLine(MENU);
    this.writePrompt();
    return this;
  }

  /**
   * Processa uma linha submetida no terminal.
   *
   * @param {string} raw
   * @returns {{ action: 'continue' | 'result' | 'error' | 'exit' | 'inactive', [key: string]: unknown }}
   */
  handleLine(raw) {
    if (!this.active) {
      return { action: 'inactive' };
    }

    const parsed = parseCommand(raw);

    switch (parsed.type) {
      case 'empty':
        this.writeLine(EMPTY_INPUT);
        this.writePrompt();
        return { action: 'continue', parsed };

      case 'help':
        this.writeLine(MENU);
        this.writePrompt();
        return { action: 'continue', parsed };

      case 'invalid':
        this.writeLine(describeInvalid(parsed));
        this.writePrompt();
        return { action: 'error', parsed };

      case 'exit':
        return this.finish();

      case 'calculate':
      default:
        return this.runCalculation(parsed);
    }
  }

  /**
   * Executa a operação pedida. Erros de domínio e falhas inesperadas são
   * reportados na saída e a sessão mantém-se ativa.
   *
   * @param {{ operation: string, operands: number[] }} parsed
   */
  runCalculation(parsed) {
    try {
      const value = this.calculation(parsed.operation, parsed.operands);
      this.results.push(value);
      this.writeLine(describeResult(value));
      this.writePrompt();
      return { action: 'result', value, parsed };
    } catch (error) {
      if (error instanceof DomainError) {
        this.writeLine(describeError(error));
        this.writePrompt();
        return { action: 'error', error, parsed };
      }

      this.writeLine(UNEXPECTED_ERROR);
      this.writePrompt();
      return { action: 'error', error, parsed };
    }
  }

  /**
   * Encerra a sessão de forma controlada: mensagem de despedida e código 0.
   * Idempotente, para que o fim do input (EOF) não repita a despedida.
   *
   * @returns {{ action: 'exit', exitCode: number }}
   */
  finish() {
    if (this.active) {
      this.active = false;
      this.exitCode = 0;
      this.writeLine(FAREWELL);
    }

    return { action: 'exit', exitCode: this.exitCode ?? 0 };
  }
}
