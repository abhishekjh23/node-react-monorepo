import type { WeatherParams, WeatherResponse } from "@app/shared";
import type { ApiClient } from "./client";

export const getWeather = (api: ApiClient, { latitude, longitude }: WeatherParams) =>
  api.fetch<WeatherResponse>(`/api/v1/weather?latitude=${latitude}&longitude=${longitude}`);
