/**
 * Registo dos cálculos efetuados na sessão ativa.
 *
 * Âmbito exclusivo da sessão: não há persistência, pelo que uma nova sessão
 * começa sempre com o histórico vazio.
 */

export interface CalculationRecord {
  /** Posição sequencial na sessão, começando em 1 (a mesma apresentada na listagem). */
  readonly position: number;
  /** Expressão tal como introduzida pelo utilizador. */
  readonly expression: string;
  /** Resultado formatado, exatamente como foi apresentado ao utilizador. */
  readonly result: string;
}

export class CalculationHistory {
  private readonly entries: CalculationRecord[] = [];

  get size(): number {
    return this.entries.length;
  }

  /** Cria um registo com a posição seguinte e devolve-o. Única operação que escreve. */
  append(expression: string, result: string): CalculationRecord {
    const record: CalculationRecord = {
      position: this.entries.length + 1,
      expression,
      result,
    };
    this.entries.push(record);
    return record;
  }

  /** Procura por posição (1-based). Devolve `undefined` se a posição não existir. */
  getByPosition(position: number): CalculationRecord | undefined {
    if (!Number.isInteger(position) || position < 1) {
      return undefined;
    }
    return this.entries[position - 1];
  }

  /** Todos os registos por ordem cronológica. */
  all(): readonly CalculationRecord[] {
    return [...this.entries];
  }

  /** Os `limit` registos mais recentes, mantendo a ordem cronológica. */
  recent(limit: number): readonly CalculationRecord[] {
    if (limit >= this.entries.length) {
      return [...this.entries];
    }
    if (limit <= 0) {
      return [];
    }
    return this.entries.slice(this.entries.length - limit);
  }
}
