import { API_URL } from './helpers.js';

// Thin fetch wrapper: adds the Bearer token, parses JSON, returns { res, data }.
// Network failures throw (caller shows an error); HTTP errors are returned for the caller to inspect.
export async function apiFetch(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}
