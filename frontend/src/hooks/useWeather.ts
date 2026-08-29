import { useQuery } from "@tanstack/react-query";
import type { WeatherParams } from "@app/shared";
import { useApi } from "./useApi";
import { getWeather } from "../api/weather";

export function useWeather(params: WeatherParams) {
  const api = useApi();

  return useQuery({
    queryKey: ["weather", params.latitude, params.longitude] as const,
    queryFn: () => getWeather(api!, params),
    enabled: api !== null,
    // Weather does not change minute to minute; don't re-fetch on every focus.
    staleTime: 10 * 60 * 1000,
  });
}
