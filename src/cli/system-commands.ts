/**
 * Comandos de sistema aceites no menu principal da calculadora.
 *
 * O parsing identifica-os e encaminha-os para o comportamento respetivo
 * (apresentar ajuda / encerrar a sessão). A apresentação do menu e o
 * encerramento efetivo são tratados fora deste módulo.
 */

export type SystemCommandId = 'help' | 'exit';

export interface SystemCommandDefinition {
  readonly id: SystemCommandId;
  /** Palavras aceites para invocar o comando. */
  readonly keywords: readonly string[];
}

export const SYSTEM_COMMANDS: readonly SystemCommandDefinition[] =
  Object.freeze([
    { id: 'help', keywords: ['ajuda', 'help', '?'] },
    { id: 'exit', keywords: ['sair', 'exit', 'quit'] },
  ] satisfies readonly SystemCommandDefinition[]);

function normalizeKeyword(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Procura o comando de sistema correspondente a um token isolado.
 * A comparação é tolerante a maiúsculas/minúsculas e a acentos.
 */
export function findSystemCommand(
  token: string,
): SystemCommandDefinition | undefined {
  const normalized = normalizeKeyword(token);
  return SYSTEM_COMMANDS.find((command) =>
    command.keywords.some((keyword) => keyword === normalized),
  );
}

/**
 * Indica se o identificador encerra a sessão.
 */
export function isExitCommand(command: SystemCommandId): boolean {
  return command === 'exit';
}
