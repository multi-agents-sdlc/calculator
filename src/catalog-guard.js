/**
 * Guarda de qualidade do catálogo de mensagens (`src/errors.js`).
 *
 * Materializa as regras de negócio da task em verificações executáveis,
 * reutilizadas pelo `npm run lint` e pelos testes:
 * - sem stack trace, sem nomes de exceções, sem jargão técnico;
 * - sempre com ação sugerida para o utilizador;
 * - sem placeholders por preencher.
 */

import { ERROR_CATALOG, ERROR_CODES, formatErrorMessage } from "./errors.js";

/**
 * Termos que nunca devem chegar ao utilizador.
 * @type {ReadonlyArray<{ label: string, pattern: RegExp }>}
 */
export const FORBIDDEN_TERMS = Object.freeze([
  { label: "stack trace", pattern: /stack/i },
  { label: "stack trace", pattern: /\btrace\b/i },
  { label: "nome de exceção", pattern: /\b(exceptions?|errors?|throw(n)?)\b/i },
  { label: "nome de exceção", pattern: /\b(Type|Range|Syntax|Reference|Eval)Error\b/ },
  { label: "jargão técnico", pattern: /\b(NaN|Infinity|undefined|null|boolean|string|number|integer|float)\b/ },
  { label: "jargão técnico", pattern: /\b(parse|null\s*pointer|exception handler|stack\s*frame)\b/i },
  { label: "detalhe interno", pattern: /\b(E_[A-Z_]+)\b/ },
]);

/** Verbos de ação aceites como "próximo passo" para o utilizador. */
export const ACTION_PATTERN =
  /\b(introduza|indique|escolha|selecione|altere|verifique|corrija|repita|tente)\b/i;

/**
 * Verifica uma mensagem ao utilizador.
 * @param {string} message
 * @returns {string[]} Lista de violações (vazia quando a mensagem é aceitável).
 */
export function checkMessageSafety(message) {
  /** @type {string[]} */
  const violations = [];

  if (typeof message !== "string" || message.trim().length === 0) {
    return ["mensagem vazia"];
  }

  for (const { label, pattern } of FORBIDDEN_TERMS) {
    if (pattern.test(message)) {
      violations.push(`contém ${label} (${pattern})`);
    }
  }

  if (!ACTION_PATTERN.test(message)) {
    violations.push("não inclui ação sugerida ao utilizador");
  }

  if (!message.trimEnd().endsWith(".")) {
    violations.push("não termina com pontuação final");
  }

  if (/\{[a-z]+\}/i.test(message)) {
    violations.push("tem placeholder por preencher");
  }

  if (/\s{2,}/.test(message)) {
    violations.push("tem espaços consecutivos");
  }

  return violations;
}

/**
 * Verifica o catálogo completo, com os placeholders preenchidos.
 * @returns {string[]} Lista de violações prefixadas pelo código interno.
 */
export function checkCatalog() {
  /** @type {string[]} */
  const violations = [];

  for (const code of Object.values(ERROR_CODES)) {
    const entry = ERROR_CATALOG[code];

    if (!entry) {
      violations.push(`${code}: entrada em falta no catálogo`);
      continue;
    }

    if (!entry.condition || entry.condition.trim().length === 0) {
      violations.push(`${code}: condição de deteção em falta`);
    }

    const rendered = formatErrorMessage(entry.template, {
      field: "primeiro operando",
      operator: "%",
    });

    for (const violation of checkMessageSafety(rendered)) {
      violations.push(`${code}: ${violation} → "${rendered}"`);
    }
  }

  return violations;
}
