const TOKEN_STORAGE_KEY = 'medireach_jwt_token';

export const API_BASE_URL =
  process.env.REACT_APP_API_URL || 'http://localhost:5050/api';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, skipAuth = false } = options;
  const token = !skipAuth ? getAuthToken() : '';

  const requestHeaders = {
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Unable to reach MediReach API server. Please ensure the backend service is running.',
      data: null,
    };
  }

  let payload = null;
  const contentType = response.headers?.get?.('content-type') || '';
  try {
    if (contentType.includes('application/json') || typeof response.json === 'function') {
      payload = await response.json();
    }
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuth) {
      setAuthToken('');
    }
    const message =
      payload?.message ||
      payload?.title ||
      payload?.error ||
      `Request failed with status ${response.status}`;
    return {
      ok: false,
      status: response.status,
      error: message,
      data: payload,
    };
  }

  return {
    ok: true,
    status: response.status,
    error: null,
    data: payload,
  };
}
