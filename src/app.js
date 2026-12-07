/**
 * Ligação da calculadora ao DOM: formulário, resultado anunciado e painel de
 * histórico. Toda a lógica de cálculo e de persistência vive fora daqui.
 */

import { CalculationError, Calculator } from './calculator.js';
import { HistoryStore, createMemoryStorage } from './history-store.js';
import { formatNumber, renderHistory } from './history-view.js';

const LOCALE = 'pt-PT';

/**
 * Usa `localStorage` quando está acessível (pode falhar em modo privado) e cai
 * para memória em vez de rebentar o arranque da aplicação.
 *
 * @param {Window|object} [win]
 * @returns {{getItem: Function, setItem: Function}}
 */
export function resolveStorage(win = globalThis) {
  try {
    const storage = win?.localStorage;
    if (!storage) {
      return createMemoryStorage();
    }
    const probeKey = '__calculator_probe__';
    storage.setItem(probeKey, '1');
    storage.removeItem(probeKey);
    return storage;
  } catch {
    return createMemoryStorage();
  }
}

export function bootstrap(doc = globalThis.document, win = globalThis.window) {
  if (!doc) {
    throw new Error('bootstrap requires a document');
  }

  const form = doc.getElementById('calculator-form');
  const input = doc.getElementById('expression');
  const resultNode = doc.getElementById('result');
  const errorNode = doc.getElementById('expression-error');
  const statusNode = doc.getElementById('status');
  const historyContainer = doc.getElementById('history-list');
  const historySection = doc.getElementById('history');
  const toggleButton = doc.getElementById('history-toggle');
  const clearButton = doc.getElementById('history-clear');
  const countNode = doc.getElementById('history-count');

  if (!form || !input || !historyContainer) {
    throw new Error('Elementos essenciais da calculadora não foram encontrados.');
  }

  const store = new HistoryStore({ storage: resolveStorage(win), limit: 50 });
  const calculator = new Calculator({ history: store });

  const announce = (message) => {
    if (statusNode) {
      statusNode.textContent = message;
    }
  };

  const clearError = () => {
    if (errorNode) {
      errorNode.textContent = '';
      errorNode.hidden = true;
    }
    input.removeAttribute('aria-invalid');
  };

  const showError = (message) => {
    if (errorNode) {
      errorNode.textContent = message;
      errorNode.hidden = false;
    }
    input.setAttribute('aria-invalid', 'true');
    announce(message);
  };

  const render = () => {
    renderHistory(doc, historyContainer, store.list(), { locale: LOCALE });
    if (countNode) {
      countNode.textContent = String(store.size);
    }
  };

  store.subscribe(render);
  render();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearError();

    try {
      const { expression, result } = calculator.calculate(input.value);
      const formatted = `${expression} = ${formatNumber(result, LOCALE)}`;
      if (resultNode) {
        resultNode.textContent = formatted;
      }
      announce(`Resultado: ${formatted}`);
    } catch (error) {
      const message =
        error instanceof CalculationError
          ? error.message
          : 'Não foi possível calcular. Verifica a expressão e tenta novamente.';
      showError(message);
    }
  });

  input.addEventListener('input', () => {
    if (errorNode && !errorNode.hidden) {
      clearError();
    }
  });

  if (toggleButton && historySection) {
    const setExpanded = (expanded) => {
      toggleButton.setAttribute('aria-expanded', String(expanded));
      toggleButton.textContent = expanded ? 'Ocultar histórico' : 'Ver histórico';
      historySection.hidden = !expanded;
    };

    setExpanded(toggleButton.getAttribute('aria-expanded') === 'true');
    toggleButton.addEventListener('click', () => {
      const expanded = toggleButton.getAttribute('aria-expanded') === 'true';
      setExpanded(!expanded);
    });
  }

  if (clearButton) {
    clearButton.addEventListener('click', () => {
      store.clear();
      announce('Histórico limpo.');
    });
  }

  return { store, calculator };
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  const start = () => bootstrap(document, window);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
}
