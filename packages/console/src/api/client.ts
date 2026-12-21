// Thin fetch wrapper used by both consoles.
//
// Until the backend implements the console routes in the spec (§5.2), every call
// resolves with demo data. Set VITE_USE_MOCKS=false to hit the real API instead.

export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== 'false';

const API_URL = '/api/v1';

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include', // workspace session cookie, bound to tenant_id server-side
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }
  return response.json();
}

/** Calls the API, or returns the mock after a short delay when mocks are on. */
export function call<T>(path: string, mock: () => T, options?: RequestInit): Promise<T> {
  if (!USE_MOCKS) return apiRequest<T>(path, options);
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(mock())), 180));
}
