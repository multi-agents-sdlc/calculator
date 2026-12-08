/**
 * API pública do menu: catálogo, parsing da escolha e leitura da entrada.
 */

export {
  EXIT_ALIASES,
  EXIT_COMMAND,
  HELP_ALIASES,
  HELP_COMMAND,
  OPERATIONS,
  formatHelp,
  formatOperationRange,
  operationById,
  operationIds,
} from './catalog.js';

export {
  IntentType,
  MenuChoiceError,
  normalizeMenuInput,
  parseMenuChoice,
} from './parseChoice.js';

export { createMenuReader, nextIntent } from './input.js';
