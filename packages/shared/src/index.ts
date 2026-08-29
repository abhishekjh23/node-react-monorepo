// Types shared by the backend and the frontend. Keeping the wire contract in
// one package means a change to a response shape is a type error on both sides
// rather than a runtime surprise on one.

// ── Notes ────────────────────────────────────────────────────────────────────

export interface Note {
  id: string;
  userId: string;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNoteRequest {
  title: string;
  body: string;
}

export interface UpdateNoteRequest {
  title?: string;
  body?: string;
}

// ── Weather (example upstream proxy) ─────────────────────────────────────────

export interface WeatherParams {
  latitude: number;
  longitude: number;
}

export interface WeatherResponse {
  latitude: number;
  longitude: number;
  /** Degrees Celsius. */
  temperature: number;
  /** Kilometres per hour. */
  windSpeed: number;
  /** WMO weather interpretation code. */
  weatherCode: number;
  /** Human-readable rendering of `weatherCode`. */
  description: string;
  /** ISO 8601 timestamp reported by the upstream provider. */
  observedAt: string;
}
