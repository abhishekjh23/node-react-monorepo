import { useMemo } from "react";
import { useAuthToken } from "./useAuthToken";
import { createApiClient, type ApiClient } from "../api/client";

/** Null until the token exists; every consuming hook stays disabled until then. */
export function useApi(): ApiClient | null {
  const token = useAuthToken();

  return useMemo(() => (token ? createApiClient(token) : null), [token]);
}
