import { describe, it, expect, vi, afterEach } from "vitest";
import { FetchHttpClient, defaultClassifier } from "./client";
import { UpstreamErrorKind } from "./upstream-error";

function stubFetch(status: number, body = "{}") {
  const mock = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: "",
    text: async () => body,
    json: async () => JSON.parse(body),
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

const client = new FetchHttpClient({ baseHeaders: { "X-Api-Key": "secret-token" } });
const call = () => client.request({ url: "https://example.test/resource", method: "GET" });

describe("FetchHttpClient", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("merges base headers, per-request headers and the JSON content type", async () => {
    const fetchMock = stubFetch(200, '{"ok":true}');

    await client.request({
      url: "https://example.test/resource",
      method: "POST",
      headers: { "X-Trace": "abc" },
      body: { a: 1 },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.test/resource",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "Content-Type": "application/json",
          "X-Api-Key": "secret-token",
          "X-Trace": "abc",
        }),
        body: '{"a":1}',
      }),
    );
  });

  it("lets a per-request header override a base header", async () => {
    const fetchMock = stubFetch(200);

    await client.request({
      url: "https://example.test/resource",
      method: "GET",
      headers: { "X-Api-Key": "override" },
    });

    expect(fetchMock.mock.calls[0][1].headers["X-Api-Key"]).toBe("override");
  });

  it("sends no body when none is given", async () => {
    const fetchMock = stubFetch(200);
    await call();

    expect(fetchMock.mock.calls[0][1].body).toBeUndefined();
  });

  it.each<[number, UpstreamErrorKind]>([
    [400, "bad_request"],
    [401, "misconfigured"],
    [403, "misconfigured"],
    [404, "not_found"],
    [429, "rate_limited"],
    [500, "unavailable"],
    [503, "unavailable"],
  ])("maps a %i response onto kind %s", async (status, kind) => {
    stubFetch(status, "upstream detail");

    await expect(call()).rejects.toMatchObject({ name: "UpstreamError", kind });
  });

  it("keeps the upstream body in the error message for logs", async () => {
    stubFetch(500, "quota exhausted");

    await expect(call()).rejects.toThrow(/quota exhausted/);
  });

  it("does not leak base headers into the error message", async () => {
    stubFetch(403, "forbidden");

    await expect(call()).rejects.toThrow(
      expect.not.stringContaining("secret-token") as unknown as string,
    );
  });

  describe("a provider-specific classifier", () => {
    /**
     * The case the seam exists for: a provider that reports a rejected key as a
     * 400, the same status it uses for genuinely malformed input. Left to the
     * status alone, a broken deployment would be reported as the caller's fault.
     */
    const classify = (status: number, body: string): UpstreamErrorKind => {
      if (body.includes("API_KEY_INVALID")) return "misconfigured";
      return defaultClassifier(status, body);
    };

    const picky = new FetchHttpClient({ classify });
    const pickyCall = () => picky.request({ url: "https://example.test/x", method: "GET" });

    it("overrides the status-based default", async () => {
      stubFetch(400, JSON.stringify({ error: { reason: "API_KEY_INVALID" } }));

      await expect(pickyCall()).rejects.toMatchObject({ kind: "misconfigured" });
    });

    it("still falls through to the default for everything else", async () => {
      stubFetch(400, JSON.stringify({ error: { reason: "MALFORMED_ID" } }));

      await expect(pickyCall()).rejects.toMatchObject({ kind: "bad_request" });
    });
  });
});
