import { WeatherResponse } from "@app/shared";
import { WEATHER_DESCRIPTIONS } from "./constants";
import { OpenMeteoResponse } from "./types";

export function describeWeatherCode(code: number): string {
  return WEATHER_DESCRIPTIONS[code] ?? "Unknown";
}

/**
 * Upstream shape → our wire contract. Returns null when the provider answered
 * 200 but without the `current` block, so the caller can treat a technically
 * successful but unusable response as a failure rather than emitting NaNs.
 */
export function toWeatherResponse(raw: OpenMeteoResponse): WeatherResponse | null {
  if (!raw.current) {
    return null;
  }

  return {
    latitude: raw.latitude,
    longitude: raw.longitude,
    temperature: raw.current.temperature_2m,
    windSpeed: raw.current.wind_speed_10m,
    weatherCode: raw.current.weather_code,
    description: describeWeatherCode(raw.current.weather_code),
    observedAt: raw.current.time,
  };
}
