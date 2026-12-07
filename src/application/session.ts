import { parseCommand } from '../domain/commands.ts';
import { ExpressionError, evaluateExpression, formatNumber } from '../domain/expression.ts';
import { CalculationHistory, type CalculationRecord } from '../domain/history.ts';

/**
 * Número máximo de registos apresentados numa listagem do histórico.
 * Quando a sessão tem mais registos, mostra os mais recentes até este limite.
 */
export const HISTORY_DISPLAY_LIMIT = 10;

export interface SessionResponse {
  /** Linhas a imprimir no terminal, pela ordem em que devem aparecer. */
  readonly lines: readonly string[];
  /** `true` quando o utilizador pediu para terminar a sessão. */
  readonly exit: boolean;
}

/**
 * Sessão de cálculo em terminal.
 *
 * Estado relevante:
 * - histórico de registos (expressão, resultado, posição);
 * - último resultado apresentado, que só é alterado por um cálculo bem-sucedido.
 *
 * Consultas ao histórico são apenas de leitura: não criam registos nem
 * alteram o último resultado apresentado.
 */
export class CalculatorSession {
  private readonly history = new CalculationHistory();
  private lastResultValue: string | null = null;

  get lastResult(): string | null {
    return this.lastResultValue;
  }

  get recordCount(): number {
    return this.history.size;
  }

  get records(): readonly CalculationRecord[] {
    return this.history.all();
  }

  handleInput(rawInput: string): SessionResponse {
    const input = rawInput.trim();
    if (input === '') {
      return { lines: [], exit: false };
    }

    const command = parseCommand(input);
    switch (command.kind) {
      case 'exit':
        return { lines: [], exit: true };
      case 'history':
        return { lines: this.describeHistory(), exit: false };
      case 'history-position':
        return { lines: [this.describePosition(command.argument)], exit: false };
      case 'calculation':
        return this.runCalculation(command.expression);
    }
  }

  private runCalculation(expression: string): SessionResponse {
    let value: number;
    try {
      value = evaluateExpression(expression);
    } catch (error) {
      const detail = error instanceof ExpressionError ? error.message : 'expressão inválida';
      return { lines: [`Erro: ${detail}`], exit: false };
    }

    const result = formatNumber(value);
    this.history.append(expression, result);
    this.lastResultValue = result;
    return { lines: [result], exit: false };
  }

  private describeHistory(): string[] {
    const total = this.history.size;
    if (total === 0) {
      return ['Histórico vazio: ainda não foram efetuados cálculos nesta sessão.'];
    }

    const visible = this.history.recent(HISTORY_DISPLAY_LIMIT);
    const header =
      visible.length < total
        ? `Histórico (últimos ${visible.length} de ${total} ${plural(total, 'registo', 'registos')}):`
        : `Histórico (${total} ${plural(total, 'registo', 'registos')}):`;

    return [header, ...visible.map(formatRecordLine)];
  }

  private describePosition(argument: string): string {
    const normalized = argument.trim();
    if (!/^-?\d+$/.test(normalized)) {
      return `Erro: posição inválida "${normalized}". Indica um número inteiro positivo (ex.: "history 2").`;
    }

    const position = Number.parseInt(normalized, 10);
    const record = this.history.getByPosition(position);
    if (record === undefined) {
      return `Erro: não existe registo na posição ${position}. ${this.describeAvailablePositions()}`;
    }

    return `Posição ${record.position}: ${record.expression} = ${record.result}`;
  }

  private describeAvailablePositions(): string {
    const total = this.history.size;
    if (total === 0) {
      return 'O histórico desta sessão está vazio.';
    }
    return `O histórico tem ${total} ${plural(total, 'registo', 'registos')} (posições 1 a ${total}).`;
  }
}

function formatRecordLine(record: CalculationRecord): string {
  return `${record.position}) ${record.expression} = ${record.result}`;
}

function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm;
}
