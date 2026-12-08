/** Executa `run` e devolve o erro lançado; falha se nada for lançado. */
export function captureError(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }

  throw new Error('Era esperado um erro de cálculo, mas a operação devolveu um resultado.');
}
