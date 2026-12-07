/** Interpretação das linhas introduzidas no terminal. */

export type SessionCommand =
  | { readonly kind: 'exit' }
  | { readonly kind: 'history' }
  | { readonly kind: 'history-position'; readonly argument: string }
  | { readonly kind: 'calculation'; readonly expression: string };

const EXIT_KEYWORDS = new Set(['exit', 'quit', 'sair']);
const HISTORY_KEYWORDS = new Set(['history', 'historico', 'histórico']);

export function parseCommand(rawInput: string): SessionCommand {
  const input = rawInput.trim();
  const [head, ...rest] = input.split(/\s+/);
  const keyword = (head ?? '').toLowerCase();

  if (EXIT_KEYWORDS.has(keyword) && rest.length === 0) {
    return { kind: 'exit' };
  }

  if (HISTORY_KEYWORDS.has(keyword)) {
    if (rest.length === 0) {
      return { kind: 'history' };
    }
    return { kind: 'history-position', argument: rest.join(' ') };
  }

  return { kind: 'calculation', expression: input };
}
