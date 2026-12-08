/**
 * Ponto de entrada público da calculadora.
 *
 * Expõe o contrato de interpretação de entrada consumido pela sessão de
 * terminal. O ciclo de leitura/apresentação é tratado nos módulos de CLI.
 */

export {
  OPERATIONS,
  describeSupportedSymbols,
  findOperationByToken,
  type OperationDefinition,
  type OperationId,
  type OperationSymbol,
} from './domain/operations.js';

export {
  SYSTEM_COMMANDS,
  findSystemCommand,
  isExitCommand,
  type SystemCommandDefinition,
  type SystemCommandId,
} from './cli/system-commands.js';

export {
  isEmptyInput,
  isCalculationInput,
  isInvalidInput,
  isSystemCommandInput,
  parseCommandLine,
  type CalculationInput,
  type EmptyInput,
  type InvalidInput,
  type ParseErrorCode,
  type ParsedInput,
  type SystemCommandInput,
} from './cli/parse-command-line.js';
