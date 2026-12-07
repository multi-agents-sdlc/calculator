/**
 * Camada de interface: liga o motor de cálculo (src/calculator.js) ao serviço
 * de histórico (src/history.js) e mantém o ecrã sincronizado.
 *
 * Toda a lógica de negócio vive nos módulos puros; aqui só existe estado de
 * apresentação, eventos e render do DOM.
 */

import { calculate, formatNumber, CalculatorError } from './calculator.js';
import {
  createHistoryStore,
  createMemoryStorage,
  describeEntry,
  HistoryStorageError,
  HistoryValidationError,
} from './history.js';

const BINARY_OPERATORS = new Set(['+', '-', '×', '÷']);
const INTERACTIVE_SELECTOR = 'button, input, textarea, select, a[href], [contenteditable="true"]';

const elements = {
  expression: document.querySelector('#display-expression'),
  value: document.querySelector('#display-value'),
  error: document.querySelector('#display-error'),
  keypad: document.querySelector('#keypad'),
  historyList: document.querySelector('#history-list'),
  historyEmpty: document.querySelector('#history-empty'),
  historyStatus: document.querySelector('#history-status'),
  historyClear: document.querySelector('#history-clear'),
};

const state = {
  expression: '',
  /** Texto já formatado para o ecrã (null quando não há resultado a mostrar). */
  display: null,
  /** Valor numérico do último resultado, para permitir encadear operações. */
  rawResult: null,
  /** Verdadeiro logo após "=" — a próxima tecla de dígito começa novo cálculo. */
  justEvaluated: false,
  error: '',
};

function resolveStorage() {
  try {
    const storage = window.localStorage;
    const probe = 'calculator.history.probe';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return createMemoryStorage();
  }
}

function createStore() {
  try {
    return createHistoryStore(resolveStorage());
  } catch {
    return createHistoryStore(createMemoryStorage());
  }
}

const history = createStore();

/* ------------------------------------------------------------------ */
/* Apresentação                                                        */
/* ------------------------------------------------------------------ */

function presentNumber(text) {
  return /^-?\d+\.\d+$/.test(text) ? text.replace('.', ',') : text;
}

function safeFormat(value) {
  try {
    return presentNumber(formatNumber(value));
  } catch {
    return String(value);
  }
}

function formatTime(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  try {
    return date.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function render() {
  elements.expression.textContent = state.expression;
  elements.value.textContent = state.display ?? '0';
  elements.error.textContent = state.error;
}

function setHistoryStatus(message, stateName = 'info') {
  elements.historyStatus.textContent = message;
  elements.historyStatus.dataset.state = stateName;
}

function reuseEntry(entry) {
  state.expression = entry.expression;
  state.display = safeFormat(entry.result);
  state.rawResult = entry.result;
  state.justEvaluated = false;
  state.error = '';
  render();
  setHistoryStatus(`Cálculo ${describeEntry(entry, safeFormat)} carregado.`);
}

function renderHistory() {
  let entries = [];

  try {
    entries = history.list();
  } catch (error) {
    entries = [];
    setHistoryStatus('Não foi possível ler o histórico guardado.', 'error');
  }

  const items = entries.map((entry) => {
    const item = document.createElement('li');

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'history__button';
    button.dataset.entryId = entry.id;
    button.setAttribute(
      'aria-label',
      `Reutilizar o cálculo ${describeEntry(entry, safeFormat)}`,
    );

    const expression = document.createElement('span');
    expression.className = 'history__expression';
    expression.textContent = entry.expression;

    const result = document.createElement('span');
    result.className = 'history__result';
    result.textContent = `= ${safeFormat(entry.result)}`;

    const time = document.createElement('time');
    time.className = 'history__time';
    time.dateTime = entry.createdAt;
    time.textContent = formatTime(entry.createdAt);

    button.append(expression, result, time);
    button.addEventListener('click', () => reuseEntry(entry));

    item.append(button);
    return item;
  });

  elements.historyList.replaceChildren(...items);
  elements.historyEmpty.hidden = items.length > 0;
  elements.historyClear.disabled = items.length === 0;
}

/* ------------------------------------------------------------------ */
/* Motor de interação                                                  */
/* ------------------------------------------------------------------ */

function lastCharacter() {
  return state.expression.slice(-1);
}

function trailingNumber() {
  const match = state.expression.match(/[0-9.]*$/);
  return match ? match[0] : '';
}

function appendToken(token) {
  if (state.justEvaluated) {
    if (BINARY_OPERATORS.has(token) && state.rawResult !== null) {
      state.expression = formatNumber(state.rawResult);
    } else {
      state.expression = '';
    }
    state.display = null;
    state.rawResult = null;
    state.justEvaluated = false;
  }

  state.error = '';
  const current = state.expression;

  if (BINARY_OPERATORS.has(token)) {
    if (current === '') {
      if (token !== '-') {
        render();
        return;
      }
    } else {
      const last = lastCharacter();
      if (BINARY_OPERATORS.has(last)) {
        state.expression = current.slice(0, -1) + token;
        render();
        return;
      }
      if (last === '(' && token !== '-') {
        render();
        return;
      }
    }
  }

  if (token === '(' && /[0-9.)]$/.test(current)) {
    // "2(" é ambíguo para o utilizador; exige operador explícito.
    render();
    return;
  }

  if (token === '.') {
    const segment = trailingNumber();
    if (segment.includes('.')) {
      render();
      return;
    }
    if (segment === '') {
      state.expression = `${current}0.`;
      render();
      return;
    }
  }

  if (token === ')') {
    const open = (current.match(/\(/g) ?? []).length;
    const close = (current.match(/\)/g) ?? []).length;
    if (open <= close || BINARY_OPERATORS.has(lastCharacter()) || current === '') {
      render();
      return;
    }
  }

  state.expression = current + token;
  render();
}

function backspace() {
  if (state.justEvaluated) {
    state.display = null;
    state.rawResult = null;
    state.justEvaluated = false;
  }
  state.error = '';
  state.expression = state.expression.slice(0, -1);
  render();
}

function clearExpression() {
  state.expression = '';
  state.display = null;
  state.rawResult = null;
  state.justEvaluated = false;
  state.error = '';
  render();
}

function saveCalculation(expression, result) {
  try {
    history.add({ expression, result });
    setHistoryStatus(`Cálculo guardado no histórico: ${expression} = ${safeFormat(result)}.`);
  } catch (error) {
    if (error instanceof HistoryStorageError || error instanceof HistoryValidationError) {
      setHistoryStatus(`O cálculo foi efetuado, mas não foi guardado: ${error.message}.`, 'error');
    } else {
      setHistoryStatus('O cálculo foi efetuado, mas não foi guardado no histórico.', 'error');
    }
  } finally {
    renderHistory();
  }
}

function commitCalculation() {
  if (state.expression.trim() === '') {
    return;
  }

  try {
    const { expression, result, display } = calculate(state.expression);
    state.expression = expression;
    state.display = presentNumber(display);
    state.rawResult = result;
    state.justEvaluated = true;
    state.error = '';
    render();
    saveCalculation(expression, result);
  } catch (error) {
    state.display = null;
    state.rawResult = null;
    state.justEvaluated = false;
    state.error =
      error instanceof CalculatorError ? error.message : 'Não foi possível calcular esta expressão.';
    render();
  }
}

function handleKeypadClick(event) {
  const button = event.target instanceof Element ? event.target.closest('button') : null;
  if (!button || !elements.keypad.contains(button)) {
    return;
  }

  const { token, action } = button.dataset;

  if (token) {
    appendToken(token);
    return;
  }

  if (action === 'clear') {
    clearExpression();
    return;
  }

  if (action === 'backspace') {
    backspace();
    return;
  }

  if (action === 'equals') {
    commitCalculation();
  }
}

function handleKeyboard(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) {
    return;
  }

  if (event.target instanceof Element && event.target.closest(INTERACTIVE_SELECTOR)) {
    return;
  }

  const { key } = event;

  if (key >= '0' && key <= '9') {
    event.preventDefault();
    appendToken(key);
    return;
  }

  if (key === '.' || key === ',') {
    event.preventDefault();
    appendToken('.');
    return;
  }

  if (key === '+' || key === '-' || key === '*' || key === '/' || key === '(' || key === ')') {
    event.preventDefault();
    appendToken(key);
    return;
  }

  if (key === 'Enter' || key === '=') {
    event.preventDefault();
    commitCalculation();
    return;
  }

  if (key === 'Backspace') {
    event.preventDefault();
    backspace();
    return;
  }

  if (key === 'Escape' || key === 'Delete' || key.toLowerCase() === 'c') {
    event.preventDefault();
    clearExpression();
  }
}

function handleClearHistory() {
  try {
    const removed = history.clear();
    setHistoryStatus(
      removed === 0
        ? 'O histórico já estava vazio.'
        : `Histórico limpo (${removed} ${removed === 1 ? 'cálculo' : 'cálculos'}).`,
    );
  } catch {
    setHistoryStatus('Não foi possível limpar o histórico.', 'error');
  }

  renderHistory();
}

elements.keypad.addEventListener('click', handleKeypadClick);
elements.historyClear.addEventListener('click', handleClearHistory);
document.addEventListener('keydown', handleKeyboard);

render();
renderHistory();
