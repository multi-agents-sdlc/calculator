/**
 * Configuração da aplicação, resolvida a partir de variáveis de ambiente.
 */

/** Porta usada quando `PORT` não está definida. */
export const DEFAULT_PORT = 3000;

/** Limite de tamanho aceite para corpos JSON. */
export const JSON_BODY_LIMIT = '10kb';

/**
 * Resolve a porta efetiva de escuta a partir do valor de `PORT`.
 *
 * @param {string|number|undefined} rawPort valor bruto de `process.env.PORT`
 * @returns {number} porta efetiva (0 permite porta aleatória, útil em testes)
 * @throws {Error} se o valor estiver definido mas não for uma porta válida
 */
export function resolvePort(rawPort) {
  if (rawPort === undefined || rawPort === null || String(rawPort).trim() === '') {
    return DEFAULT_PORT;
  }

  const port = Number(String(rawPort).trim());

  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(
      `PORT inválida: "${rawPort}". Define um inteiro entre 0 e 65535.`,
    );
  }

  return port;
}
