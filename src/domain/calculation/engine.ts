import { formatDecimal, isIntegerDecimal, type DecimalValue } from "./decimal";
import { operatorNotImplementedError, operatorUnsupportedError, type CalculationError } from "./errors";
import { normalizeOperator, OPERATORS, type Operator } from "./operators";
import { parseOperand } from "./operand";

/** Entrada raw vinda da interface: o motor valida tudo antes de calcular. */
export type OperandInput = string | null | undefined;
export type OperatorInput = string | null | undefined;

/**
 * Pedido de cálculo. Os operandos chegam como texto introduzido pelo
 * utilizador; a validação de formato acontece sempre antes da aritmética.
 */
export interface CalculationInput {
  readonly operandA: OperandInput;
  readonly operandB: OperandInput;
  readonly operator: OperatorInput;
}

/** Resultado de sucesso: valor exato mais a apresentação para o utilizador. */
export interface CalculationSuccess {
  readonly ok: true;
  readonly operator: Operator;
  readonly value: DecimalValue;
  /** Texto pronto a apresentar (pt-PT, sem zeros à direita supérfluos). */
  readonly display: string;
  /** `true` quando o resultado é inteiro (ex.: 10 ÷ 2 = 5). */
  readonly isInteger: boolean;
}

/** Resultado do motor: sucesso com valor numérico ou erro tipado. */
export type CalculationResult = CalculationSuccess | CalculationError;

/** Contexto entregue a cada implementação de operação, já validado. */
export interface OperationContext {
  readonly operator: Operator;
  readonly left: DecimalValue;
  readonly right: DecimalValue;
}

/** As operações podem devolver valor ou um erro de domínio (ex.: ÷ 0). */
export type OperationOutcome = { readonly ok: true; readonly value: DecimalValue } | CalculationError;

/**
 * Implementação de uma operação aritmética. As tasks de adição, subtração,
 * multiplicação e divisão só precisam de devolver o `DecimalValue` correto:
 * validação de operandos, normalização do operador e formatação ficam no motor.
 */
export interface Operation {
  readonly operator: Operator;
  execute(context: OperationContext): OperationOutcome;
}

export interface CalculationEngine {
  /**
   * Valida e executa o pedido. Nunca lança exceções para input inválido.
   *
   * Ordem de validação (determinística): operador → operando A → operando B →
   * disponibilidade da operação.
   */
  calculate(input: CalculationInput): CalculationResult;
}

export interface CreateCalculationEngineOptions {
  /** Operações registadas. Vazio significa apenas validação + erros tipados. */
  readonly operations?: readonly Operation[];
}

function toSuccess(operator: Operator, value: DecimalValue): CalculationSuccess {
  return {
    ok: true,
    operator,
    value,
    display: formatDecimal(value),
    isInteger: isIntegerDecimal(value),
  };
}

/**
 * Cria o motor de cálculo com o conjunto de operações indicado.
 *
 * @throws {Error} se a mesma operação for registada duas vezes (erro de
 * configuração do programa, não do utilizador).
 */
export function createCalculationEngine(options: CreateCalculationEngineOptions = {}): CalculationEngine {
  const operations = new Map<Operator, Operation>();

  for (const operation of options.operations ?? []) {
    if (!OPERATORS.includes(operation.operator)) {
      throw new Error(`Operador desconhecido registado: "${String(operation.operator)}".`);
    }
    if (operations.has(operation.operator)) {
      throw new Error(`Operação duplicada registada para o operador "${operation.operator}".`);
    }
    operations.set(operation.operator, operation);
  }

  return {
    calculate(input: CalculationInput): CalculationResult {
      const operator = normalizeOperator(input.operator);
      if (operator === null) return operatorUnsupportedError();

      const left = parseOperand(input.operandA, "A");
      if (!left.ok) return left;

      const right = parseOperand(input.operandB, "B");
      if (!right.ok) return right;

      const operation = operations.get(operator);
      if (operation === undefined) return operatorNotImplementedError(operator);

      const outcome = operation.execute({ operator, left: left.value, right: right.value });
      if (!outcome.ok) return outcome;

      return toSuccess(operator, outcome.value);
    },
  };
}
