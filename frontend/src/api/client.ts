const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

export interface ApiClient {
  fetch: <T>(path: string, options?: RequestInit) => Promise<T>;
}

export function createApiClient(token: string): ApiClient {
  return {
    fetch: async <T>(path: string, options: RequestInit = {}): Promise<T> => {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...((options.headers as Record<string, string>) ?? {}),
      };

      const res = await fetch(`${BACKEND_URL}${path}`, { ...options, headers });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          (body as { error?: string }).error ?? `Request failed with status ${res.status}`,
        );
      }

      // 204 and other empty responses have no JSON body to parse.
      if (res.status === 204) {
        return undefined as T;
      }

      return res.json();
    },
  };
}
