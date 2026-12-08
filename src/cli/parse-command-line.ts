/**
 * Interpretação e validação da linha introduzida pelo utilizador no terminal.
 *
 * Responsabilidades deste módulo:
 *  - distinguir entrada vazia, comando de sistema e comando de cálculo;
 *  - reconhecer o operador (símbolo ou palavra) e extrair os operandos;
 *  - validar o número de operandos e o tipo numérico de cada um;
 *  - devolver um resultado tipado, com o motivo explícito de cada rejeição.
 *
 * Não executa cálculos, não escreve no terminal e não termina o processo:
 * essas responsabilidades pertencem às camadas que consomem este resultado.
 */

import {
  describeSupportedSymbols,
  findOperationByToken,
  type OperationDefinition,
} from '../domain/operations.js';
import {
  findSystemCommand,
  type SystemCommandId,
} from './system-commands.js';

export type ParseErrorCode =
  /** Token isolado que não é operação, comando de sistema, nem número. */
  | 'UNKNOWN_COMMAND'
  /** Nenhum token da entrada corresponde a um operador reconhecido. */
  | 'UNKNOWN_OPERATION'
  /** A entrada contém mais do que um operador. */
  | 'AMBIGUOUS_OPERATION'
  /** O operador existe mas está numa posição não suportada. */
  | 'INVALID_OPERATOR_POSITION'
  /** Comando de sistema submetido com argumentos. */
  | 'UNEXPECTED_ARGUMENTS'
  /** Número de operandos diferente da aridade da operação. */
  | 'INVALID_OPERAND_COUNT'
  /** Operando que não é um número válido. */
  | 'INVALID_OPERAND';

/** Linha vazia ou apenas com espaços: nada a executar. */
export interface EmptyInput {
  readonly kind: 'empty';
  readonly raw: string;
}

/** Comando de sistema reconhecido (ajuda / encerramento). */
export interface SystemCommandInput {
  readonly kind: 'system';
  readonly command: SystemCommandId;
  readonly raw: string;
}

/** Comando de cálculo válido, pronto a ser entregue à execução. */
export interface CalculationInput {
  readonly kind: 'calculation';
  readonly operation: OperationDefinition;
  readonly operands: readonly number[];
  readonly raw: string;
}

/** Entrada rejeitada, com motivo estável e mensagem apresentável ao utilizador. */
export interface InvalidInput {
  readonly kind: 'invalid';
  readonly code: ParseErrorCode;
  readonly message: string;
  readonly raw: string;
}

export type ParsedInput =
  | EmptyInput
  | SystemCommandInput
  | CalculationInput
  | InvalidInput;

const TOKEN_SEPARATOR = /\s+/;

/**
 * Um operando é um número decimal opcionalmente assinalado e com expoente
 * opcional. `NaN`, `Infinity`, `1.2.3` e `3,5` são rejeitados: o separador
 * decimal aceite é o ponto, para não haver ambiguidade com milhares.
 */
const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/**
 * Posições suportadas para o operador: prefixa (`+ 2 3`) ou infixa (`2 + 3`).
 */
const SUPPORTED_OPERATOR_POSITIONS: readonly number[] = [0, 1];

function invalid(
  raw: string,
  code: ParseErrorCode,
  message: string,
): InvalidInput {
  return { kind: 'invalid', code, message, raw };
}

function parseOperand(token: string): number | undefined {
  if (!NUMBER_PATTERN.test(token)) {
    return undefined;
  }
  const value = Number(token);
  return Number.isFinite(value) ? value : undefined;
}

function describeInvalidOperand(token: string): string {
  const base = `Operando inválido: "${token}". Os operandos devem ser números, por exemplo 12, -3.5 ou 1e3.`;
  return token.includes(',')
    ? `${base} Usa o ponto (.) como separador decimal.`
    : base;
}

function describeOperandCount(
  operation: OperationDefinition,
  received: number,
): string {
  const example = [operation.symbol, ...Array.from({ length: operation.arity }, (_, index) => String(index + 1))].join(' ');
  return `Número de operandos inválido para "${operation.symbol}": esperados ${operation.arity}, recebidos ${received}. Exemplo: "${example}".`;
}

/**
 * Interpreta uma linha submetida pelo utilizador.
 *
 * A função é pura e determinística: para a mesma linha devolve sempre o mesmo
 * resultado e nunca lança exceção, pelo que a sessão pode continuar ativa após
 * qualquer erro de entrada.
 */
export function parseCommandLine(raw: string): ParsedInput {
  const trimmed = raw.trim();

  if (trimmed === '') {
    return { kind: 'empty', raw };
  }

  const tokens = trimmed.split(TOKEN_SEPARATOR);
  const [firstToken] = tokens;

  const systemCommand = firstToken === undefined ? undefined : findSystemCommand(firstToken);
  if (systemCommand !== undefined) {
    if (tokens.length > 1) {
      return invalid(
        raw,
        'UNEXPECTED_ARGUMENTS',
        `O comando "${firstToken}" não aceita argumentos.`,
      );
    }
    return { kind: 'system', command: systemCommand.id, raw };
  }

  const operatorIndexes = tokens.reduce<number[]>((indexes, token, index) => {
    if (findOperationByToken(token) !== undefined) {
      indexes.push(index);
    }
    return indexes;
  }, []);

  if (operatorIndexes.length === 0) {
    return tokens.length === 1
      ? invalid(
          raw,
          'UNKNOWN_COMMAND',
          `Comando não reconhecido: "${trimmed}". Escreve "ajuda" para ver as operações disponíveis.`,
        )
      : invalid(
          raw,
          'UNKNOWN_OPERATION',
          `Operação não reconhecida. Usa um destes operadores: ${describeSupportedSymbols()}.`,
        );
  }

  if (operatorIndexes.length > 1) {
    return invalid(
      raw,
      'AMBIGUOUS_OPERATION',
      'A entrada contém mais do que uma operação. Indica apenas um operador.',
    );
  }

  const [operatorIndex] = operatorIndexes;
  if (operatorIndex === undefined) {
    // Inalcançável: o comprimento foi validado acima.
    return invalid(raw, 'UNKNOWN_OPERATION', 'Operação não reconhecida.');
  }

  const operationToken = tokens[operatorIndex];
  if (operationToken === undefined) {
    return invalid(raw, 'UNKNOWN_OPERATION', 'Operação não reconhecida.');
  }

  const operation = findOperationByToken(operationToken);
  if (operation === undefined) {
    return invalid(raw, 'UNKNOWN_OPERATION', 'Operação não reconhecida.');
  }

  if (!SUPPORTED_OPERATOR_POSITIONS.includes(operatorIndex)) {
    return invalid(
      raw,
      'INVALID_OPERATOR_POSITION',
      'Coloca o operador antes dos operandos ("+ 2 3") ou entre eles ("2 + 3").',
    );
  }

  const operandTokens = tokens.filter((_, index) => index !== operatorIndex);

  if (operandTokens.length !== operation.arity) {
    return invalid(
      raw,
      'INVALID_OPERAND_COUNT',
      describeOperandCount(operation, operandTokens.length),
    );
  }

  const operands: number[] = [];
  for (const token of operandTokens) {
    const operand = parseOperand(token);
    if (operand === undefined) {
      return invalid(raw, 'INVALID_OPERAND', describeInvalidOperand(token));
    }
    operands.push(operand);
  }

  return { kind: 'calculation', operation, operands, raw };
}

export function isEmptyInput(input: ParsedInput): input is EmptyInput {
  return input.kind === 'empty';
}

export function isSystemCommandInput(
  input: ParsedInput,
): input is SystemCommandInput {
  return input.kind === 'system';
}

export function isCalculationInput(
  input: ParsedInput,
): input is CalculationInput {
  return input.kind === 'calculation';
}

export function isInvalidInput(input: ParsedInput): input is InvalidInput {
  return input.kind === 'invalid';
}
