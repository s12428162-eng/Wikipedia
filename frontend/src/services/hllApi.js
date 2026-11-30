const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

async function request(path, { signal, body } = {}) {
  let response;
  try {
    response = await fetch(`${baseUrl}/v1/hll${path}`, {
      signal,
      ...(body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw Object.assign(new Error('Could not connect to the evaluation API.', { cause: error }), {
      code: 'NETWORK_ERROR',
    });
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    const message = response.ok ? 'The evaluation API returned invalid JSON.' : `Evaluation request failed (HTTP ${response.status}).`;
    throw Object.assign(new Error(message, { cause: error }), {
      code: 'INVALID_JSON',
      status: response.status,
    });
  }

  if (!response.ok || payload?.success === false) {
    const error = payload?.error;
    const message = error?.message ?? (typeof error === 'string' ? error : `Evaluation request failed (HTTP ${response.status}).`);
    throw Object.assign(new Error(message), {
      code: error?.code ?? 'HTTP_ERROR',
      details: error?.details,
      status: response.status,
    });
  }
  if (payload?.success !== true || !Object.hasOwn(payload, 'data')) {
    throw Object.assign(new Error('The evaluation API returned an unexpected response.'), {
      code: 'INVALID_RESPONSE',
      status: response.status,
    });
  }
  return payload;
}

export function getEvaluation(datasetSize, signal) {
  return request(`/evaluation?datasetSize=${encodeURIComponent(datasetSize)}`, { signal });
}

export function getEvaluationResults(datasetSize, signal) {
  return request(`/evaluation/results?datasetSize=${encodeURIComponent(datasetSize)}`, { signal });
}

export function simulateEvaluation(datasetSize, signal) {
  return request('/evaluation/simulate', { signal, body: { datasetSize } });
}

export function getAccuracy(signal) {
  return request('/accuracy', { signal });
}

export function getAccuracyPoint(datasetSize, signal) {
  return request(`/accuracy/${encodeURIComponent(datasetSize)}`, { signal });
}

export function getMemory(datasetSize, signal) {
  return request(`/memory?datasetSize=${encodeURIComponent(datasetSize)}`, { signal });
}

export function getExecutionTime(datasetSize, signal) {
  return request(`/execution-time?datasetSize=${encodeURIComponent(datasetSize)}`, { signal });
}
