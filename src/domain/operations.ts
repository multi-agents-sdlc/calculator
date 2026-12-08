/**
 * Catálogo de operações suportadas pela calculadora.
 *
 * Este módulo é agnóstico do transporte: não conhece o terminal nem a forma
 * como a linha de entrada foi escrita. Serve de fonte única de verdade para o
 * parser de entrada (que valida operador e aridade) e para a camada de
 * execução (que resolve o cálculo).
 */

export type OperationSymbol = '+' | '-' | '*' | '/' | '%' | '^';

export type OperationId =
  | 'add'
  | 'subtract'
  | 'multiply'
  | 'divide'
  | 'modulo'
  | 'power';

export interface OperationDefinition {
  readonly id: OperationId;
  /** Símbolo canónico usado na sintaxe curta (ex.: `+ 2 3`). */
  readonly symbol: OperationSymbol;
  /** Palavras aceites como alternativa ao símbolo (ex.: `soma 2 3`). */
  readonly keywords: readonly string[];
  /** Número de operandos esperados pela operação. */
  readonly arity: number;
}

export const OPERATIONS: readonly OperationDefinition[] = Object.freeze([
  {
    id: 'add',
    symbol: '+',
    keywords: ['soma', 'somar', 'adicao', 'adicionar', 'add'],
    arity: 2,
  },
  {
    id: 'subtract',
    symbol: '-',
    keywords: ['subtracao', 'subtrair', 'sub', 'menos'],
    arity: 2,
  },
  {
    id: 'multiply',
    symbol: '*',
    keywords: ['multiplicacao', 'multiplicar', 'mul', 'vezes'],
    arity: 2,
  },
  {
    id: 'divide',
    symbol: '/',
    keywords: ['divisao', 'dividir', 'div'],
    arity: 2,
  },
  {
    id: 'modulo',
    symbol: '%',
    keywords: ['resto', 'modulo', 'mod'],
    arity: 2,
  },
  {
    id: 'power',
    symbol: '^',
    keywords: ['potencia', 'potenciacao', 'pow'],
    arity: 2,
  },
] satisfies readonly OperationDefinition[]);

/**
 * Remove acentos e normaliza maiúsculas/minúsculas para comparação de tokens.
 * Nunca é usado para alterar o valor dos operandos.
 */
function normalizeKeyword(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Procura a operação correspondente a um token isolado (símbolo ou palavra).
 * A comparação é tolerante a maiúsculas/minúsculas e a acentos.
 *
 * @returns a definição da operação, ou `undefined` se o token não for um operador.
 */
export function findOperationByToken(
  token: string,
): OperationDefinition | undefined {
  const normalized = normalizeKeyword(token);
  return OPERATIONS.find(
    (operation) =>
      operation.symbol === normalized ||
      operation.keywords.some((keyword) => keyword === normalized),
  );
}

/**
 * Lista canónica de símbolos aceites, usada nas mensagens de erro.
 */
export function describeSupportedSymbols(): string {
  return OPERATIONS.map((operation) => operation.symbol).join(' ');
}
