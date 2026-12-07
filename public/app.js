const USER_ID_STORAGE_KEY = 'calculator.userId';
const HISTORY_LIMIT = 20;

const form = document.getElementById('calculator-form');
const expressionInput = document.getElementById('expression');
const submitButton = document.getElementById('submit-button');
const formError = document.getElementById('form-error');
const resultMessage = document.getElementById('result');

const historySection = document.getElementById('history-section');
const historyList = document.getElementById('history-list');
const historyStatus = document.getElementById('history-status');
const historyEmpty = document.getElementById('history-empty');
const historyError = document.getElementById('history-error');
const historyErrorText = document.getElementById('history-error-text');
const refreshButton = document.getElementById('refresh-button');
const retryButton = document.getElementById('history-retry');

/** @type {AbortController | null} */
let historyRequest = null;
let historyRequestId = 0;

/**
 * Identidade local do utilizador: permite manter o histórico por dispositivo
 * sem introduzir autenticação nesta fase.
 * @returns {string}
 */
function getUserId() {
  try {
    const stored = window.localStorage.getItem(USER_ID_STORAGE_KEY);

    if (stored && /^[A-Za-z0-9_-]{1,64}$/.test(stored)) {
      return stored;
    }

    const generated = `user-${createId()}`.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
    window.localStorage.setItem(USER_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'local-user';
  }
}

/** @returns {string} */
function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

/**
 * @param {string} path
 * @param {RequestInit} options
 * @returns {Promise<unknown>}
 */
async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-User-Id': getUserId(),
      ...(options.headers ?? {}),
    },
  });

  let payload = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload && payload.error && typeof payload.error.message === 'string'
        ? payload.error.message
        : 'Não foi possível concluir o pedido. Tenta novamente.';

    const error = new Error(message);
    // @ts-expect-error anotação dinâmica para o chamador distinguir falhas da API
    error.code = payload && payload.error ? payload.error.code : 'unknown_error';
    throw error;
  }

  return payload;
}

/** @param {string | null} message */
function setFormError(message) {
  if (!formError) return;

  if (message) {
    formError.textContent = message;
    formError.hidden = false;
  } else {
    formError.textContent = '';
    formError.hidden = true;
  }
}

/** @param {string | null} message */
function setResult(message) {
  if (!resultMessage) return;

  if (message) {
    resultMessage.textContent = message;
    resultMessage.hidden = false;
  } else {
    resultMessage.textContent = '';
    resultMessage.hidden = true;
  }
}

/** @param {boolean} busy */
function setSubmitBusy(busy) {
  if (!submitButton || !form) return;

  submitButton.disabled = busy;
  submitButton.textContent = busy ? 'A calcular…' : 'Calcular';
  form.setAttribute('aria-busy', busy ? 'true' : 'false');
}

/** @param {string} isoDate @returns {string} */
function formatTimestamp(isoDate) {
  const date = new Date(isoDate);

  if (Number.isNaN(date.getTime())) {
    return 'Data desconhecida';
  }

  return new Intl.DateTimeFormat('pt-PT', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

/** @param {number} value @returns {string} */
function formatResult(value) {
  if (!Number.isFinite(value)) {
    return String(value);
  }

  return new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 10 }).format(value);
}

/**
 * @param {Array<{ id: string, expression: string, result: number, createdAt: string }>} items
 */
function renderHistory(items) {
  if (!historyList || !historyEmpty) return;

  historyList.replaceChildren();

  if (items.length === 0) {
    historyEmpty.hidden = false;
    return;
  }

  historyEmpty.hidden = true;

  for (const item of items) {
    const listItem = document.createElement('li');
    listItem.className = 'history-item';

    const expression = document.createElement('span');
    expression.className = 'history-expression';
    expression.textContent = item.expression;

    const result = document.createElement('strong');
    result.className = 'history-result';
    result.textContent = `= ${formatResult(item.result)}`;

    const time = document.createElement('time');
    time.className = 'history-time';
    time.dateTime = item.createdAt;
    time.textContent = formatTimestamp(item.createdAt);

    listItem.append(expression, result, time);
    historyList.append(listItem);
  }
}

/**
 * Carrega o histórico do utilizador. Pedidos concorrentes são cancelados e
 * respostas fora de ordem são ignoradas.
 * @returns {Promise<void>}
 */
async function loadHistory() {
  if (!historyStatus || !historyError || !historySection) return;

  historyRequest?.abort();
  historyRequest = new AbortController();
  const requestId = ++historyRequestId;

  historyError.hidden = true;
  historyStatus.textContent = 'A carregar histórico…';
  historySection.setAttribute('aria-busy', 'true');

  try {
    const payload = await apiRequest(`/api/calculations?limit=${HISTORY_LIMIT}`, {
      method: 'GET',
      signal: historyRequest.signal,
    });

    if (requestId !== historyRequestId) return;

    const items = payload && Array.isArray(payload.items) ? payload.items : [];
    renderHistory(items);
    historyStatus.textContent =
      items.length === 0
        ? ''
        : `${payload.total} cálculo(s) no histórico, ${items.length} apresentado(s).`;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    if (requestId !== historyRequestId) return;

    historyErrorText.textContent =
      error instanceof Error
        ? error.message
        : 'Não foi possível carregar o histórico. Tenta novamente.';
    historyError.hidden = false;
    historyStatus.textContent = '';
  } finally {
    if (requestId === historyRequestId) {
      historySection.setAttribute('aria-busy', 'false');
    }
  }
}

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  setFormError(null);
  setResult(null);

  const expression = expressionInput?.value.trim() ?? '';

  if (expression.length === 0) {
    setFormError('Escreve uma expressão para calcular.');
    expressionInput?.focus();
    return;
  }

  if (expression.length > 120) {
    setFormError('A expressão não pode exceder 120 caracteres.');
    expressionInput?.focus();
    return;
  }

  setSubmitBusy(true);

  try {
    const calculation = await apiRequest('/api/calculations', {
      method: 'POST',
      body: JSON.stringify({ expression }),
    });

    setResult(`${calculation.expression} = ${formatResult(calculation.result)}`);
    expressionInput.value = '';
    await loadHistory();
  } catch (error) {
    setFormError(error instanceof Error ? error.message : 'Ocorreu um erro ao calcular.');
  } finally {
    setSubmitBusy(false);
  }
});

document.querySelectorAll('[data-insert]').forEach((button) => {
  button.addEventListener('click', () => {
    if (!expressionInput) return;

    const value = button.getAttribute('data-insert') ?? '';
    expressionInput.value += value === '−' ? '-' : value;
    expressionInput.focus();
  });
});

document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => {
    if (!expressionInput) return;

    if (button.getAttribute('data-action') === 'backspace') {
      expressionInput.value = expressionInput.value.slice(0, -1);
    } else {
      expressionInput.value = '';
    }

    expressionInput.focus();
  });
});

refreshButton?.addEventListener('click', () => {
  void loadHistory();
});

retryButton?.addEventListener('click', () => {
  void loadHistory();
});

void loadHistory();
