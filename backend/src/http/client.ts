import { UpstreamError, UpstreamErrorKind } from "./upstream-error";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface HttpRequest {
  url: string;
  method: HttpMethod;
  /** Per-request headers, merged over the client's base headers. */
  headers?: Record<string, string>;
  body?: object | null;
}

/**
 * Outbound HTTP seam. Services depend on this interface rather than on
 * `fetch`, so they can be tested without network access.
 */
export interface HttpClient {
  request<T>(request: HttpRequest): Promise<T>;
}

/**
 * Translates a provider's wire error into our transport-level taxonomy.
 *
 * The response body is passed as well as the status because status alone is
 * often not enough. Providers commonly report a rejected API key as 400 — the
 * same status they use for a caller's malformed input — so a classifier that
 * reads only the status would blame the caller for our own misconfiguration,
 * and a broken deployment would look like ordinary bad traffic.
 */
export type ErrorClassifier = (status: number, body: string) => UpstreamErrorKind;

export const defaultClassifier: ErrorClassifier = (status) => {
  if (status === 400) return "bad_request";
  if (status === 401 || status === 403) return "misconfigured";
  if (status === 404) return "not_found";
  if (status === 429) return "rate_limited";
  if (status >= 500) return "unavailable";
  return "unknown";
};

export interface FetchHttpClientOptions {
  /** Sent on every request; a per-request header of the same name wins. */
  baseHeaders?: Record<string, string>;
  /**
   * Provider-specific status semantics. Supply one per integration rather than
   * teaching this class about any particular API.
   */
  classify?: ErrorClassifier;
}

/** `fetch`-backed client. One instance per upstream provider. */
export class FetchHttpClient implements HttpClient {
  private readonly baseHeaders: Record<string, string>;
  private readonly classify: ErrorClassifier;

  constructor(options: FetchHttpClientOptions = {}) {
    this.baseHeaders = options.baseHeaders ?? {};
    this.classify = options.classify ?? defaultClassifier;
  }

  public async request<T>({ url, method, headers, body }: HttpRequest): Promise<T> {
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...this.baseHeaders,
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const errorBody = await res.text();
      throw new UpstreamError(
        this.classify(res.status, errorBody),
        `Upstream error: ${res.status} ${res.statusText} — ${errorBody}`,
      );
    }

    return res.json() as Promise<T>;
  }
}
