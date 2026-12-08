/**
 * Regras de cálculo da calculadora.
 *
 * O domínio não conhece terminal, parsing nem I/O: apenas operações e os seus
 * invariantes (por exemplo, não é possível dividir por zero).
 */

export type OperationId = 'add' | 'subtract' | 'multiply' | 'divide';

export type DomainErrorCode = 'DIVISION_BY_ZERO' | 'INVALID_OPERAND';

/** Erro de domínio: representa uma operação inválida, não uma falha técnica. */
export class CalculationError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = 'CalculationError';
    this.code = code;
  }
}

export interface OperationDefinition {
  readonly id: OperationId;
  /** Nome canónico mostrado ao utilizador (sem acentos, fácil de escrever). */
  readonly label: string;
  /** Símbolo usado na apresentação do resultado. */
  readonly symbol: string;
  /** Sintaxe esperada no terminal. */
  readonly usage: string;
  /** Exemplo válido para a operação. */
  readonly example: string;
  /** Palavras aceites pelo parsing (já normalizadas: minúsculas e sem acentos). */
  readonly aliases: readonly string[];
}

const DIACRITICS = /\p{Diacritic}/gu;

/**
 * Normaliza um token para comparação: minúsculas, sem acentos e sem espaços
 * nas extremidades. Permite aceitar "subtração" e "subtracao" indistintamente.
 */
export function normalizeToken(token: string): string {
  return token.normalize('NFD').replace(DIACRITICS, '').trim().toLowerCase();
}

export const OPERATIONS: readonly OperationDefinition[] = [
  {
    id: 'add',
    label: 'soma',
    symbol: '+',
    usage: 'soma <operando1> <operando2>',
    example: 'soma 2 3',
    aliases: ['soma', 'somar', 'add', 'mais', '+'],
  },
  {
    id: 'subtract',
    label: 'subtracao',
    symbol: '-',
    usage: 'subtracao <operando1> <operando2>',
    example: 'subtracao 7 2',
    aliases: ['subtracao', 'subtrair', 'sub', 'subtract', 'menos', '-'],
  },
  {
    id: 'multiply',
    label: 'multiplicacao',
    symbol: '×',
    usage: 'multiplicacao <operando1> <operando2>',
    example: 'multiplicacao 4 2.5',
    aliases: ['multiplicacao', 'multiplicar', 'mult', 'mul', 'multiply', 'vezes', 'x', '*'],
  },
  {
    id: 'divide',
    label: 'divisao',
    symbol: '÷',
    usage: 'divisao <dividendo> <divisor>',
    example: 'divisao 10 4',
    aliases: ['divisao', 'dividir', 'div', 'divide', '/', ':'],
  },
];

/** Devolve a operação cujo nome, alias ou símbolo corresponde ao token. */
export function findOperation(token: string): OperationDefinition | undefined {
  const normalized = normalizeToken(token);
  if (normalized === '') return undefined;
  return OPERATIONS.find((operation) => operation.aliases.includes(normalized));
}

/** Devolve a definição de uma operação conhecida. */
export function getOperation(id: OperationId): OperationDefinition {
  const operation = OPERATIONS.find((candidate) => candidate.id === id);
  if (!operation) {
    throw new Error(`Operação desconhecida: ${id}`);
  }
  return operation;
}

/** Aplica a operação aos operandos, protegendo os invariantes do domínio. */
export function calculate(operation: OperationId, left: number, right: number): number {
  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    throw new CalculationError('INVALID_OPERAND', 'os operandos têm de ser números finitos');
  }

  switch (operation) {
    case 'add':
      return left + right;
    case 'subtract':
      return left - right;
    case 'multiply':
      return left * right;
    case 'divide':
      if (right === 0) {
        throw new CalculationError('DIVISION_BY_ZERO', 'não é possível dividir por zero');
      }
      return left / right;
  }
}
