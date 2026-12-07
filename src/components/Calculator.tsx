import { useState, type FormEvent } from 'react';

import { CalculationError, evaluateExpression } from '../domain/calculator';
import { formatNumber } from '../domain/format';

export interface CalculatorProps {
  readonly onCalculate: (expression: string, result: number) => void;
}

export function Calculator({ onCalculate }: CalculatorProps) {
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const expressionId = 'calculator-expression';
  const hintId = 'calculator-expression-hint';
  const errorId = 'calculator-expression-error';
  const resultId = 'calculator-result';

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    try {
      const value = evaluateExpression(expression);
      setResult(value);
      setError(null);
      onCalculate(expression.trim(), value);
    } catch (cause) {
      setResult(null);
      setError(
        cause instanceof CalculationError
          ? cause.message
          : 'Não foi possível calcular esta expressão.',
      );
    }
  };

  const describedBy = error !== null ? `${hintId} ${errorId}` : hintId;

  return (
    <section className="card" aria-labelledby="calculator-heading">
      <h2 id="calculator-heading">Calculadora</h2>

      <form className="calculator" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor={expressionId}>Expressão</label>
          <input
            id={expressionId}
            name="expression"
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            value={expression}
            placeholder="2 + 2 * 3"
            aria-describedby={describedBy}
            aria-invalid={error !== null}
            onChange={(event) => {
              setExpression(event.target.value);
            }}
          />
          <p id={hintId} className="field__hint">
            Usa números, +, -, *, / e parênteses. Depois carrega em Calcular.
          </p>
          {error !== null && (
            <p id={errorId} className="field__error" role="alert">
              {error}
            </p>
          )}
        </div>

        <button type="submit" className="button button--primary">
          Calcular
        </button>
      </form>

      <p id={resultId} className="result" role="status" aria-live="polite">
        {result === null ? '' : `${expression.trim()} = ${formatNumber(result)}`}
      </p>
    </section>
  );
}
