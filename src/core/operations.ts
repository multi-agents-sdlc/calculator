import { addDecimals, subtractDecimals, type Decimal } from './decimal';

/**
 * Símbolos das quatro operações fundamentais do produto. Apenas as operações
 * registadas em `OPERATIONS` estão disponíveis; as restantes devolvem
 * `UNSUPPORTED_OPERATION` até serem implementadas.
 */
export type OperationSymbol = '+' | '-' | '×' | '÷';

export interface Operation {
  readonly symbol: OperationSymbol;
  /** Nome em português, útil para mensagens e etiquetas acessíveis. */
  readonly name: string;
  readonly apply: (first: Decimal, second: Decimal) => Decimal;
}

export const ADDITION: Operation = {
  symbol: '+',
  name: 'adição',
  apply: addDecimals,
};

export const SUBTRACTION: Operation = {
  symbol: '-',
  name: 'subtração',
  apply: subtractDecimals,
};

/** Operações disponíveis para a interface, pela ordem de apresentação. */
export const SUPPORTED_OPERATIONS: readonly Operation[] = [ADDITION, SUBTRACTION];

const OPERATIONS_BY_SYMBOL: ReadonlyMap<string, Operation> = new Map(
  SUPPORTED_OPERATIONS.map((operation) => [operation.symbol, operation]),
);

/** Devolve a operação registada para o símbolo indicado, se existir. */
export function findOperation(symbol: string): Operation | undefined {
  return OPERATIONS_BY_SYMBOL.get(symbol.trim());
}
