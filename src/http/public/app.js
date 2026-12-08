const API_URL = '/api/calculations';
const PAGE_SIZE = 20;

const form = document.querySelector('#calculator-form');
const input = document.querySelector('#expression');
const submitButton = document.querySelector('#submit');
const resultOutput = document.querySelector('#result');
const formError = document.querySelector('#form-error');
const historyList = document.querySelector('#history');
const historyStatus = document.querySelector('#history-status');
const historyEmpty = document.querySelector('#history-empty');
const refreshButton = document.querySelector('#refresh');
const clearButton = document.querySelector('#clear');

const numberFormat = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 12 });
const dateFormat = new Intl.DateTimeFormat('pt-PT', { dateStyle: 'short', timeStyle: 'short' });

let isSubmitting = false;
let isLoadingHistory = false;

/**
 * Lê a mensagem de erro do contrato da API, com fallback seguro.
 * @param {Response} response
 * @returns {Promise<string>}
 */
async function readErrorMessage(response) {
  try {
    const payload = await response.json();
    return payload?.error?.message ?? 'Não foi possível concluir o pedido.';
  } catch {
    return 'Não foi possível concluir o pedido.';
  }
}

async function requestJson(url, options) {
  let response;

  try {
    response = await fetch(url, options);
  } catch {
    throw new Error('Sem ligação ao servidor. Verifica a rede e tenta novamente.');
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
}

function setSubmitting(value) {
  isSubmitting = value;
  submitButton.disabled = value;
  submitButton.textContent = value ? 'A calcular…' : 'Calcular';
  form.setAttribute('aria-busy', String(value));
}

function clearError() {
  formError.textContent = '';
  formError.hidden = true;
}

function showError(message) {
  formError.textContent = message;
  formError.hidden = false;
}

function showResult(calculation, stored) {
  const result = numberFormat.format(calculation.result);
  resultOutput.textContent = stored
    ? `${calculation.expression} = ${result}`
    : `${calculation.expression} = ${result} (não foi possível guardar no histórico)`;
}

function renderHistory(items) {
  historyList.replaceChildren();

  items.forEach((item) => {
    const entry = document.createElement('li');
    entry.className = 'history__item';

    const expression = document.createElement('span');
    expression.className = 'history__expression';
    expression.textContent = item.expression;

    const value = document.createElement('span');
    value.className = 'history__result';
    value.textContent = `= ${numberFormat.format(item.result)}`;

    const time = document.createElement('time');
    time.className = 'history__time';
    time.dateTime = item.createdAt;
    time.textContent = dateFormat.format(new Date(item.createdAt));

    entry.append(expression, value, time);
    entry.dataset.id = item.id;
    historyList.append(entry);
  });

  historyEmpty.hidden = items.length > 0;
  clearButton.disabled = items.length === 0;
}

async function loadHistory() {
  if (isLoadingHistory) {
    return;
  }

  isLoadingHistory = true;
  historyStatus.textContent = 'A carregar histórico…';
  historyList.setAttribute('aria-busy', 'true');

  try {
    const payload = await requestJson(`${API_URL}?limit=${PAGE_SIZE}&offset=0`);
    renderHistory(payload.data ?? []);
    const total = payload.meta?.total ?? 0;
    historyStatus.textContent = total === 0
      ? ''
      : `${total} ${total === 1 ? 'cálculo guardado' : 'cálculos guardados'}.`;
  } catch (error) {
    historyStatus.textContent = `Não foi possível carregar o histórico. ${error.message}`;
  } finally {
    isLoadingHistory = false;
    historyList.removeAttribute('aria-busy');
  }
}

form?.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (isSubmitting) {
    return;
  }

  const expression = input.value.trim();

  if (expression === '') {
    showError('Introduz uma expressão para calcular.');
    input.focus();
    return;
  }

  clearError();
  setSubmitting(true);

  try {
    const payload = await requestJson(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expression }),
    });

    showResult(payload.data, payload.stored !== false);
    input.value = '';
    await loadHistory();
  } catch (error) {
    showError(error.message);
    resultOutput.textContent = '';
  } finally {
    setSubmitting(false);
    input.focus();
  }
});

refreshButton?.addEventListener('click', () => {
  void loadHistory();
});

clearButton?.addEventListener('click', async () => {
  const confirmed = window.confirm('Queres apagar todo o histórico de cálculos?');

  if (!confirmed) {
    return;
  }

  clearButton.disabled = true;
  historyStatus.textContent = 'A limpar histórico…';

  try {
    const payload = await requestJson(API_URL, { method: 'DELETE' });
    renderHistory([]);
    historyStatus.textContent = payload.removed === 0
      ? 'O histórico já estava vazio.'
      : 'Histórico apagado.';
  } catch (error) {
    historyStatus.textContent = `Não foi possível limpar o histórico. ${error.message}`;
    clearButton.disabled = false;
  }
});

input?.addEventListener('input', () => {
  if (!formError.hidden) {
    clearError();
  }
});

void loadHistory();
