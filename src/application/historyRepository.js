/**
 * Porta de persistência do histórico de cálculos.
 *
 * O domínio e a aplicação conhecem apenas este contrato; os adapters
 * (ficheiro JSON por utilizador, base de dados relacional, memória) ficam na
 * camada de infraestrutura.
 *
 * @typedef {Readonly<{
 *   id: string,
 *   userId: string,
 *   expression: string,
 *   result: number,
 *   createdAt: string,
 * }>} CalculationRecord
 *
 * @typedef {Readonly<{ items: CalculationRecord[], total: number }>} HistoryPage
 *
 * @typedef {object} HistoryRepository
 * @property {(calculation: CalculationRecord) => Promise<CalculationRecord>} save
 * @property {(userId: string, options: { limit: number, offset: number }) => Promise<HistoryPage>} listByUser
 */

/**
 * Verifica, na inicialização, que o adapter cumpre o contrato da porta.
 *
 * @param {unknown} repository
 * @returns {HistoryRepository}
 */
export function assertHistoryRepository(repository) {
  const candidate = /** @type {Record<string, unknown>} */ (repository);

  if (
    !repository ||
    typeof candidate.save !== 'function' ||
    typeof candidate.listByUser !== 'function'
  ) {
    throw new TypeError(
      'O repositório de histórico deve implementar save() e listByUser().',
    );
  }

  return /** @type {HistoryRepository} */ (candidate);
}

/**
 * Ordenação canónica do histórico: mais recente primeiro, com desempate
 * estável por id.
 *
 * @param {CalculationRecord} left
 * @param {CalculationRecord} right
 * @returns {number}
 */
export function compareCalculationsDesc(left, right) {
  if (left.createdAt === right.createdAt) {
    return right.id.localeCompare(left.id);
  }

  return right.createdAt.localeCompare(left.createdAt);
}
