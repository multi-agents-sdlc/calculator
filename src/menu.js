/**
 * Texto do menu principal da calculadora em terminal.
 *
 * Este módulo é puro: não lê da entrada padrão, não executa cálculos e não
 * mantém estado de sessão. Apenas define a representação textual do menu e a
 * forma como o mesmo é escrito no terminal, para que possa ser reimpresso
 * após cada acção sem duplicar ou corromper a saída.
 */

/** Título apresentado no topo do menu. */
export const MENU_TITLE = 'CALCULADORA EM TERMINAL';

/** Largura da moldura do menu (em caracteres). */
export const MENU_WIDTH = 66;

/** Prefixo mostrado ao utilizador à espera de uma escolha. */
export const MENU_PROMPT = '> ';

/**
 * Operações suportadas pela calculadora.
 *
 * `number` é o valor que o utilizador introduz para escolher a operação.
 */
export const OPERATIONS = Object.freeze([
  Object.freeze({ number: 1, id: 'addition', label: 'Adição', expression: 'a + b', arity: 2 }),
  Object.freeze({ number: 2, id: 'subtraction', label: 'Subtração', expression: 'a - b', arity: 2 }),
  Object.freeze({ number: 3, id: 'multiplication', label: 'Multiplicação', expression: 'a x b', arity: 2 }),
  Object.freeze({ number: 4, id: 'division', label: 'Divisão', expression: 'a / b', arity: 2 }),
]);

/** Primeiro número válido de operação. */
export const FIRST_OPERATION_NUMBER = OPERATIONS[0].number;

/** Último número válido de operação. */
export const LAST_OPERATION_NUMBER = OPERATIONS[OPERATIONS.length - 1].number;

/** Comandos textuais reconhecidos em qualquer momento da sessão. */
export const COMMANDS = Object.freeze({
  help: 'ajuda',
  exit: 'sair',
});

/** Descrição de cada comando, pela ordem em que é apresentado no menu. */
export const COMMAND_DESCRIPTIONS = Object.freeze({
  [COMMANDS.help]: 'mostrar a lista de operações e comandos',
  [COMMANDS.exit]: 'encerrar a aplicação',
});

/** Instrução que explica como introduzir a escolha. */
export const MENU_INSTRUCTION = `Introduza o número da operação (${FIRST_OPERATION_NUMBER}-${LAST_OPERATION_NUMBER}) ou um comando e prima Enter.`;

const LABEL_WIDTH = OPERATIONS.reduce((width, operation) => Math.max(width, operation.label.length), 0);
const COMMAND_WIDTH = Object.values(COMMANDS).reduce((width, command) => Math.max(width, command.length), 0);

/**
 * Completa `text` com espaços até `width` caracteres (nunca trunca).
 *
 * @param {string} text
 * @param {number} width
 * @returns {string}
 */
function padEnd(text, width) {
  return text.length >= width ? text : text + ' '.repeat(width - text.length);
}

/**
 * Centra `text` dentro da moldura do menu (nunca trunca).
 *
 * @param {string} text
 * @returns {string}
 */
function center(text) {
  const offset = Math.max(0, Math.floor((MENU_WIDTH - text.length) / 2));
  return ' '.repeat(offset) + text;
}

/** Linha horizontal da moldura do menu. */
function rule() {
  return '='.repeat(MENU_WIDTH);
}

/**
 * Linhas com as operações numeradas.
 *
 * @returns {string[]}
 */
export function formatOperationLines() {
  return OPERATIONS.map(
    (operation) => `  ${operation.number} - ${padEnd(operation.label, LABEL_WIDTH)}  (${operation.expression})`,
  );
}

/**
 * Linhas com os comandos de ajuda e de saída.
 *
 * @returns {string[]}
 */
export function formatCommandLines() {
  return Object.entries(COMMAND_DESCRIPTIONS).map(
    ([command, description]) => `  ${padEnd(command, COMMAND_WIDTH)} - ${description}`,
  );
}

/**
 * Texto completo do menu, terminado por uma quebra de linha.
 *
 * A função é determinística: chamá-la várias vezes devolve sempre exactamente
 * o mesmo texto, o que garante que reimprimir o menu não duplica nem trunca
 * linhas.
 *
 * @returns {string}
 */
export function formatMenu() {
  return [
    rule(),
    center(MENU_TITLE),
    rule(),
    '',
    'Operações disponíveis:',
    ...formatOperationLines(),
    '',
    'Comandos:',
    ...formatCommandLines(),
    '',
    MENU_INSTRUCTION,
    '',
  ].join('\n');
}

/**
 * Cria um renderizador do menu ligado a uma função de escrita.
 *
 * Cada chamada a `print()` escreve o bloco completo do menu seguido do
 * prompt, sem escrever nada mais. Assim o menu pode ser reimpresso após
 * qualquer acção mantendo o mesmo conteúdo e legibilidade.
 *
 * @param {(chunk: string) => void} [write]
 * @returns {{ print: () => void, text: () => string }}
 */
export function createMenuRenderer(write = defaultWrite) {
  return {
    print() {
      write(formatMenu());
      write(MENU_PROMPT);
    },
    text() {
      return formatMenu();
    },
  };
}

/**
 * Escreve o menu no destino indicado.
 *
 * @param {(chunk: string) => void} [write]
 * @returns {void}
 */
export function printMenu(write = defaultWrite) {
  createMenuRenderer(write).print();
}

/**
 * Saída padrão usada quando nenhuma função de escrita é fornecida.
 *
 * @param {string} chunk
 * @returns {void}
 */
function defaultWrite(chunk) {
  process.stdout.write(chunk);
}
