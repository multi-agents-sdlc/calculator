/**
 * Cliente da API de tarefas. Concentra o contrato HTTP num unico modulo para
 * que a UI nao conheca detalhes de transporte.
 */

async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(path, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  if (response.status === 204) return null;

  const text = await response.text();
  let payload = null;
  if (text.trim().length > 0) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const error = new Error(
      payload?.error?.message ?? 'Não foi possível concluir a operação. Tente novamente.',
    );
    error.status = response.status;
    error.code = payload?.error?.code ?? 'unknown_error';
    error.details = Array.isArray(payload?.error?.details) ? payload.error.details : [];
    throw error;
  }

  return payload;
}

export async function listTasks() {
  const payload = await request('/api/tasks');
  return Array.isArray(payload?.tasks) ? payload.tasks : [];
}

export function createTask(input) {
  return request('/api/tasks', { method: 'POST', body: input });
}

export function updateTask(id, input) {
  return request(`/api/tasks/${encodeURIComponent(id)}`, { method: 'PUT', body: input });
}

export function deleteTask(id) {
  return request(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
