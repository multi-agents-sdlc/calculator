import {
  ExpressionError,
  evaluate,
  formatResult,
  MAX_EXPRESSION_LENGTH,
} from '../calculator/evaluate.js';
import {
  DEFAULT_HISTORY_LIMIT,
  HistoryValidationError,
  createHistoryStore,
} from '../history/historyStore.js';
import { createHistoryPort } from '../history/localStorageAdapter.js';
import { buildSummary, toHistoryView } from './historyView.js';

/** Store usado pela aplicação real (localStorage, com fallback em memória). */
export function createAppHistoryStore() {
  return createHistoryStore({ port: createHistoryPort(), limit: DEFAULT_HISTORY_LIMIT });
}

function createHistoryItem(doc, item) {
  const li = doc.createElement('li');
  li.className = 'history__item';
  li.dataset.entryId = item.id;
  li.setAttribute('aria-label', item.accessibleLabel);

  const expression = doc.createElement('span');
  expression.className = 'history__expression';
  expression.textContent = item.expression;

  const equals = doc.createElement('span');
  equals.className = 'history__equals';
  equals.setAttribute('aria-hidden', 'true');
  equals.textContent = '=';

  const result = doc.createElement('span');
  result.className = 'history__result';
  result.textContent = item.result;

  const time = doc.createElement('time');
  time.className = 'history__time';
  time.setAttribute('datetime', item.timeDateTime);
  time.textContent = item.timeLabel;

  li.append(expression, equals, result, time);
  return li;
}

/**
 * Liga a UI ao store do histórico. Devolve funções para uso/teste manual.
 * @param {{ document?: Document, store?: ReturnType<typeof createHistoryStore> }} [options]
 */
export function startApp(options = {}) {
  const doc = options.document ?? globalThis.document;
  const store = options.store ?? createAppHistoryStore();

  if (!doc) {
    throw new Error('startApp requer um documento.');
  }

  const el = {
    form: doc.getElementById('calculator-form'),
    input: doc.getElementById('expression'),
    submit: doc.getElementById('calculate'),
    error: doc.getElementById('expression-error'),
    result: doc.getElementById('result'),
    historyTitle: doc.getElementById('history-title'),
    historyList: doc.getElementById('history-list'),
    historyEmpty: doc.getElementById('history-empty'),
    historySummary: doc.getElementById('history-summary'),
    historyStatus: doc.getElementById('history-status'),
    historyWarning: doc.getElementById('history-warning'),
    clearButton: doc.getElementById('clear-history'),
  };

  if (!el.form || !el.input || !el.historyList) {
    throw new Error('startApp: markup da calculadora em falta.');
  }

  el.input.maxLength = MAX_EXPRESSION_LENGTH;

  function announce(message) {
    if (el.historyStatus) {
      el.historyStatus.textContent = message;
    }
  }

  function showFieldError(message) {
    if (!el.error) {
      return;
    }
    el.error.textContent = message;
    el.error.hidden = message === '';
    el.input.setAttribute('aria-invalid', message === '' ? 'false' : 'true');
  }

  function render(snapshot) {
    const view = toHistoryView(snapshot.entries);
    const hasEntries = view.length > 0;

    el.historyList.replaceChildren(...view.map((item) => createHistoryItem(doc, item)));
    el.historyList.hidden = !hasEntries;

    if (el.historyEmpty) {
      el.historyEmpty.hidden = hasEntries;
    }
    if (el.historySummary) {
      el.historySummary.textContent = buildSummary(view.length, { limit: snapshot.limit });
    }
    if (el.clearButton) {
      el.clearButton.disabled = !hasEntries;
    }
    if (el.historyWarning) {
      el.historyWarning.hidden = !snapshot.error;
      el.historyWarning.textContent = snapshot.error ? snapshot.error.message : '';
    }
  }

  function calculate(expression) {
    showFieldError('');

    let value;
    try {
      value = evaluate(expression);
    } catch (error) {
      const message =
        error instanceof ExpressionError
          ? error.message
          : 'Não foi possível calcular esta expressão. Tenta novamente.';
      showFieldError(message);
      if (el.result) {
        el.result.textContent = '';
        el.result.hidden = true;
      }
      announce('O cálculo não foi realizado.');
      el.input.focus();
      return null;
    }

    const resultText = formatResult(value);
    if (el.result) {
      el.result.hidden = false;
      el.result.textContent = resultText;
    }

    try {
      store.record({ expression, result: resultText });
      announce('Cálculo guardado no histórico.');
    } catch (error) {
      const message =
        error instanceof HistoryValidationError
          ? error.message
          : 'O cálculo foi feito mas não foi guardado no histórico.';
      announce(message);
    }

    return resultText;
  }

  el.form.addEventListener('submit', (event) => {
    event.preventDefault();
    // O submit é síncrono; desativar o botão evita duplicados por duplo clique/Enter.
    if (el.submit) {
      el.submit.disabled = true;
    }
    try {
      calculate(el.input.value);
    } finally {
      if (el.submit) {
        el.submit.disabled = false;
      }
    }
  });

  el.clearButton?.addEventListener('click', () => {
    const hadEntries = store.list().length > 0;
    store.clear();
    announce(hadEntries ? 'Histórico limpo.' : 'O histórico já estava vazio.');
    // O botão fica desativado após limpar; move o foco para um alvo válido.
    el.historyTitle?.focus();
  });

  store.subscribe(render);
  render(store.getSnapshot());

  return { store, render, calculate };
}
