// Client fetch helpers: throw an Error carrying the API's message and field errors.

export type ApiError = Error & { fields?: Record<string, string> };

export async function fetchJSON<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json", ...init.headers } : init?.headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(data.error ?? "Something went wrong"), { fields: data.fields }) as ApiError;
  }
  return data as T;
}

export const postJSON = <T = unknown>(url: string, body: unknown) =>
  fetchJSON<T>(url, { method: "POST", body: JSON.stringify(body) });
