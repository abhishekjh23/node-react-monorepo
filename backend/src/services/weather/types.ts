/**
 * The shape Open-Meteo actually returns, kept separate from our own
 * `WeatherResponse`. Upstream field names never leak past the mapper, so a
 * provider change is a one-file change.
 */
export interface OpenMeteoResponse {
  latitude: number;
  longitude: number;
  current?: {
    time: string;
    temperature_2m: number;
    wind_speed_10m: number;
    weather_code: number;
  };
}
