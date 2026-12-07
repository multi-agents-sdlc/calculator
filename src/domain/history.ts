/**
 * Histórico de cálculos da sessão ativa.
 *
 * O histórico tem âmbito exclusivo da instância: vive apenas em memória, não é
 * persistido entre sessões e nunca é partilhado entre instâncias distintas.
 */

/** Registo imutável de um cálculo efetuado com sucesso na sessão. */
export interface CalculationRecord {
  /** Posição sequencial do registo na sessão, começando em 1. */
  readonly position: number;
  /** Expressão tal como foi introduzida pelo utilizador. */
  readonly expression: string;
  /** Resultado numérico do cálculo. */
  readonly result: number;
}

export class SessionHistory {
  private readonly records: CalculationRecord[] = [];

  /** Número de registos existentes no histórico. */
  get size(): number {
    return this.records.length;
  }

  /**
   * Regista um cálculo concluído com sucesso e devolve o registo criado.
   *
   * A posição é atribuída pela ordem de inserção, garantindo uma sequência
   * cronológica sem lacunas.
   */
  record(expression: string, result: number): CalculationRecord {
    const entry: CalculationRecord = {
      position: this.records.length + 1,
      expression,
      result,
    };

    this.records.push(entry);
    return entry;
  }

  /** Todos os registos, por ordem cronológica (do mais antigo para o mais recente). */
  all(): readonly CalculationRecord[] {
    return [...this.records];
  }

  /** Registo na posição indicada, ou `undefined` se a posição não existir. */
  atPosition(position: number): CalculationRecord | undefined {
    if (!Number.isInteger(position) || position < 1) {
      return undefined;
    }

    return this.records[position - 1];
  }
}
