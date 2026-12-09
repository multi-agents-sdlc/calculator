/**
 * Falso determinístico de I/O de consola para os testes do fluxo interativo.
 * Reproduz `ask` devolvendo respostas pré-programadas e guarda tudo o que
 * foi impresso, sem tocar em stdin/stdout reais.
 */

/**
 * @param {string[]} answers respostas devolvidas por `ask`, por ordem
 */
export function createFakeIo(answers) {
  const queue = [...answers];
  /** @type {string[]} */
  const printed = [];
  /** @type {string[]} */
  const prompts = [];

  return {
    printed,
    prompts,
    print(line) {
      printed.push(line);
    },
    async ask(question) {
      prompts.push(question);

      if (queue.length === 0) {
        throw new Error(
          `O teste esgotou as respostas: a aplicação pediu "${question}" mais vezes do que o esperado.`,
        );
      }

      return queue.shift();
    },
    /** Respostas que ficaram por consumir (deteta pedidos a menos). */
    get pendingAnswers() {
      return [...queue];
    },
    /** Todo o output como um único texto, para asserts por padrão. */
    get output() {
      return printed.join('\n');
    },
  };
}
