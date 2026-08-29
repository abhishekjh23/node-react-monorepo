import { describe, it, expect, beforeEach } from "vitest";
import { WeatherService } from "./index";
import { FakeHttpClient } from "../../test/fakes";
import { UpstreamError, UpstreamErrorKind } from "../../http/upstream-error";
import { OpenMeteoResponse } from "./types";

const ZAGREB = { latitude: 45.8131, longitude: 15.9772 };

const upstreamPayload = (overrides: Partial<OpenMeteoResponse["current"]> = {}) =>
  ({
    latitude: 45.81,
    longitude: 15.98,
    current: {
      time: "2026-08-29T10:00",
      temperature_2m: 24.4,
      wind_speed_10m: 11.2,
      weather_code: 3,
      ...overrides,
    },
  }) as OpenMeteoResponse;

describe("WeatherService", () => {
  let httpClient: FakeHttpClient;
  let service: WeatherService;

  beforeEach(() => {
    httpClient = new FakeHttpClient();
    service = new WeatherService(httpClient);
  });

  it("asks the provider for the requested coordinates", async () => {
    httpClient.queue(upstreamPayload());

    await service.getCurrentWeather(ZAGREB);

    expect(httpClient.requests).toHaveLength(1);
    expect(httpClient.requests[0].url).toContain("latitude=45.8131");
    expect(httpClient.requests[0].url).toContain("longitude=15.9772");
    expect(httpClient.requests[0].method).toBe("GET");
  });

  it("maps the upstream payload onto the shared wire contract", async () => {
    httpClient.queue(upstreamPayload());

    const result = await service.getCurrentWeather(ZAGREB);

    expect(result).toMatchObject({ success: true });
    if (!result.success) return;
    expect(result.data).toEqual({
      latitude: 45.81,
      longitude: 15.98,
      temperature: 24.4,
      windSpeed: 11.2,
      weatherCode: 3,
      description: "Overcast",
      observedAt: "2026-08-29T10:00",
    });
  });

  it("falls back to 'Unknown' for an unrecognised weather code", async () => {
    httpClient.queue(upstreamPayload({ weather_code: 4242 }));

    const result = await service.getCurrentWeather(ZAGREB);

    expect(result).toMatchObject({ success: true });
    if (!result.success) return;
    expect(result.data.description).toBe("Unknown");
  });

  it("treats a 200 with no current block as an upstream failure", async () => {
    httpClient.queue({ latitude: 45.81, longitude: 15.98 });

    expect(await service.getCurrentWeather(ZAGREB)).toMatchObject({
      success: false,
      status: 502,
    });
  });

  // Every transport failure kind, without a real key or a real outage.
  it.each<[UpstreamErrorKind, number]>([
    ["bad_request", 400],
    ["not_found", 404],
    ["rate_limited", 502],
    ["misconfigured", 502],
    ["unavailable", 502],
    ["unknown", 500],
  ])("converts an upstream %s into a %i", async (kind, status) => {
    httpClient.queueError(new UpstreamError(kind, `forced ${kind}`));

    expect(await service.getCurrentWeather(ZAGREB)).toMatchObject({ success: false, status });
  });

  it("never reports our own misconfiguration as the caller's fault", async () => {
    httpClient.queueError(new UpstreamError("misconfigured", "API key rejected"));

    const result = await service.getCurrentWeather(ZAGREB);

    expect(result).toMatchObject({ success: false, error: "Upstream service unavailable" });
    if (result.success) return;
    expect(result.error).not.toContain("key");
  });

  it("converts a non-UpstreamError rejection into a 500", async () => {
    httpClient.queueError(new Error("socket hang up"));

    expect(await service.getCurrentWeather(ZAGREB)).toMatchObject({ success: false, status: 500 });
  });
});
