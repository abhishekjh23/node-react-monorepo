import { useWeather } from "../hooks/useWeather";

/** Demonstrates consuming the upstream-proxy route. */
export function WeatherPanel() {
  const { data, isPending, isError, error } = useWeather({ latitude: 45.8131, longitude: 15.9772 });

  if (isPending) {
    return <p className="text-sm text-ink-400">Loading weather…</p>;
  }

  if (isError) {
    return <p className="text-sm text-danger-600">Weather unavailable: {error.message}</p>;
  }

  return (
    <div className="flex items-baseline gap-3 text-sm text-ink-600">
      <span className="text-2xl font-semibold text-ink-900">{Math.round(data.temperature)}°C</span>
      <span>{data.description}</span>
      <span className="text-ink-400">wind {Math.round(data.windSpeed)} km/h</span>
    </div>
  );
}
