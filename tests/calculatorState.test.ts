import { describe, expect, it } from "vitest";

import { createCalculator, selectedOperation } from "../src/application/calculatorState";
import { DIVISION_BY_ZERO_MESSAGE } from "../src/application/calculate";
import { getOperandFieldProps } from "../src/ui/fieldProps";

describe("calculator state", () => {
  it("executa o cálculo numa única confirmação", () => {
    const calculator = createCalculator();
    calculator.setOperand("A", "2");
    calculator.setOperand("B", "3");
    calculator.setOperation("+");

    const state = calculator.submit();

    expect(state.status).toBe("success");
    expect(state.result).toBe("5");
    expect(state.errors).toEqual({ operandA: null, operandB: null, operation: null });
    expect(selectedOperation(state)).toBe("+");
  });

  it("não deixa resultado residual quando a validação falha", () => {
    const calculator = createCalculator();
    calculator.setOperand("A", "2");
    calculator.setOperand("B", "3");
    calculator.setOperation("+");
    expect(calculator.submit().result).toBe("5");

    calculator.setOperand("B", "abc");
    const state = calculator.submit();

    expect(state.status).toBe("error");
    expect(state.result).toBeNull();
    expect(state.errors.operandB).toContain("Operando B");
    expect(state.errors.operandA).toBeNull();
  });

  it("identifica o operando A vazio e não executa a operação", () => {
    const calculator = createCalculator();
    calculator.setOperand("B", "3");
    calculator.setOperation("+");

    const state = calculator.submit();

    expect(state.result).toBeNull();
    expect(state.errorCode).toBe("INVALID_OPERAND");
    expect(state.errors.operandA).toContain("Operando A");
    expect(state.errors.operandA).toContain("vazio");
  });

  it("apresenta a mensagem de divisão por zero sem resultado numérico", () => {
    const calculator = createCalculator({ operandA: "9", operandB: "0", operation: "÷" });

    const state = calculator.submit();

    expect(state.result).toBeNull();
    expect(state.status).toBe("error");
    expect(state.errors.operandB).toBe(DIVISION_BY_ZERO_MESSAGE);
  });

  it("normaliza espaços antes de calcular", () => {
    const calculator = createCalculator();
    calculator.setOperand("A", " 7 ");
    calculator.setOperand("B", " 3 ");
    calculator.setOperation("+");

    expect(calculator.submit().result).toBe("10");
  });

  it("limpa o erro do campo quando o utilizador corrige a entrada", () => {
    const calculator = createCalculator();
    calculator.setOperand("A", "");
    calculator.setOperation("+");
    expect(calculator.submit().errors.operandA).not.toBeNull();

    const state = calculator.setOperand("A", "5");

    expect(state.errors.operandA).toBeNull();
    expect(state.result).toBeNull();
    expect(state.status).toBe("idle");

    calculator.setOperand("B", "5");
    expect(calculator.submit().result).toBe("10");
  });

  it("rejeita confirmação sem operação selecionada", () => {
    const calculator = createCalculator({ operandA: "2", operandB: "3" });

    const state = calculator.submit();

    expect(state.status).toBe("error");
    expect(state.result).toBeNull();
    expect(state.errors.operation).toContain("Operação inválida");
  });

  it("reset devolve o estado inicial", () => {
    const calculator = createCalculator({ operandA: "2", operandB: "3", operation: "+" });
    calculator.submit();

    const state = calculator.reset();

    expect(state).toEqual({
      operandA: "",
      operandB: "",
      operation: "",
      result: null,
      status: "idle",
      errors: { operandA: null, operandB: null, operation: null },
      errorCode: null,
    });
  });
});

describe("acessibilidade dos campos de operando", () => {
  it("associa rótulo, ajuda e erro ao campo inválido", () => {
    const calculator = createCalculator({ operandA: "", operandB: "abc", operation: "+" });
    const state = calculator.submit();

    const fieldA = getOperandFieldProps(state, "A");
    expect(fieldA.id).toBe("operand-a");
    expect(fieldA.label).toBe("Operando A");
    expect(fieldA.required).toBe(true);
    expect(fieldA.inputMode).toBe("decimal");
    expect(fieldA.invalid).toBe(true);
    expect(fieldA.errorMessage).toContain("Operando A");
    expect(fieldA.describedBy).toBe("operand-a-help operand-a-error");

    const fieldB = getOperandFieldProps(createCalculator().getState(), "B");
    expect(fieldB.id).toBe("operand-b");
    expect(fieldB.invalid).toBe(false);
    expect(fieldB.describedBy).toBe("operand-b-help");
    expect(fieldB.helpText).toContain("separador decimal");
  });
});
