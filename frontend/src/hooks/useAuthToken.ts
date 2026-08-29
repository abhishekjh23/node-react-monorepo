import { useEffect, useState } from "react";

const STORAGE_KEY = "app.token";

/**
 * ⚠️  Pairs with the backend's development auth stub: this invents an id and
 * sends it as a bearer token, which the server trusts as-is. It identifies a
 * browser, it does not authenticate a user.
 *
 * Replace both sides together — a real login flow here, real verification in
 * `backend/src/middleware/auth.ts`.
 */
export function useAuthToken(): string | null {
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    // localStorage throws in some privacy modes; a fresh id per session is a
    // fine fallback for a stub.
    try {
      const existing = window.localStorage.getItem(STORAGE_KEY);
      if (existing) {
        setToken(existing);
        return;
      }

      const created = crypto.randomUUID();
      window.localStorage.setItem(STORAGE_KEY, created);
      setToken(created);
    } catch {
      setToken(crypto.randomUUID());
    }
  }, []);

  return token;
}
