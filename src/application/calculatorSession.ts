/**
 * Sessão de cálculo: coordena avaliação de expressões, registo no histórico e
 * consulta do histórico.
 *
 * Regras garantidas por este caso de uso:
 * - um cálculo só é registado depois de avaliado com sucesso;
 * - a consulta do histórico (lista ou detalhe) nunca cria registos nem altera o
 *   último resultado;
 * - uma entrada inválida devolve mensagem de erro e a sessão continua utilizável.
 */

import { helpLines } from './help.js';
import {
  DEFAULT_HISTORY_LIMIT,
  formatHistoryRecordDetail,
  formatHistoryRecordNotFound,
  formatHistoryView,
  formatInvalidHistoryPosition,
} from './historyView.js';
import { parseCommand } from '../cli/commands.js';
import { ExpressionError, evaluateExpression } from '../domain/evaluator.js';
import { formatResult } from '../domain/format.js';
import { SessionHistory, type CalculationRecord } from '../domain/history.js';

export type SessionOutcomeType = 'result' | 'history' | 'historyEntry' | 'error' | 'info' | 'noop' | 'quit';

export interface SessionOutcome {
  readonly type: SessionOutcomeType;
  /** Linhas a apresentar ao utilizador, pela ordem em que devem ser impressas. */
  readonly lines: readonly string[];
}

export interface CalculatorSessionOptions {
  /** Limite de registos apresentados na listagem de histórico. */
  readonly historyLimit?: number;
}

export class CalculatorSession {
  private readonly history = new SessionHistory();

  private readonly historyLimit: number;

  private lastRecord: CalculationRecord | null = null;

  constructor(options: CalculatorSessionOptions = {}) {
    const limit = options.historyLimit ?? DEFAULT_HISTORY_LIMIT;

    if (!Number.isInteger(limit) || limit < 1) {
      throw new RangeError('O limite de histórico deve ser um inteiro positivo.');
    }

    this.historyLimit = limit;
  }

  /** Último cálculo concluído com sucesso, ou `null` se ainda não existir. */
  get lastResult(): CalculationRecord | null {
    return this.lastRecord;
  }

  /** Número de registos existentes no histórico da sessão. */
  get historySize(): number {
    return this.history.size;
  }

  /** Registo na posição indicada, ou `undefined` se a posição não existir. */
  recordAt(position: number): CalculationRecord | undefined {
    return this.history.atPosition(position);
  }

  /**
   * Processa uma linha introduzida no terminal e devolve o que deve ser
   * apresentado ao utilizador.
   */
  submit(input: string): SessionOutcome {
    const command = parseCommand(input);

    switch (command.type) {
      case 'empty':
        return { type: 'noop', lines: [] };

      case 'quit':
        return { type: 'quit', lines: [] };

      case 'help':
        return { type: 'info', lines: helpLines() };

      case 'history':
        return { type: 'history', lines: formatHistoryView(this.history.all(), this.historyLimit) };

      case 'invalidHistoryEntry':
        return { type: 'error', lines: [formatInvalidHistoryPosition(command.argument)] };

      case 'historyEntry':
        return this.showHistoryEntry(command.position);

      case 'calculation':
        return this.calculate(command.expression);
    }
  }

  private showHistoryEntry(position: number): SessionOutcome {
    const record = this.history.atPosition(position);

    if (record === undefined) {
      return { type: 'error', lines: [formatHistoryRecordNotFound(position, this.history.size)] };
    }

    return { type: 'historyEntry', lines: [formatHistoryRecordDetail(record)] };
  }

  private calculate(expression: string): SessionOutcome {
    let value: number;

    try {
      value = evaluateExpression(expression);
    } catch (error) {
      const message =
        error instanceof ExpressionError ? error.message : 'Não foi possível avaliar a expressão.';

      return { type: 'error', lines: [`Erro: ${message}`] };
    }

    const record = this.history.record(expression, value);
    this.lastRecord = record;

    // O formato da saída normal do cálculo mantém-se: apenas o resultado.
    return { type: 'result', lines: [formatResult(value)] };
  }
}
