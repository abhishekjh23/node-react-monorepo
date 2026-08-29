import { AppDependencies } from "../container";
import { AppOptions, createApp } from "../app";
import { ResponseCache } from "../middleware/caching";
import { NotesService } from "../services/notes";
import { WeatherService } from "../services/weather";
import { FakeHttpClient, InMemoryNotesRepository } from "./fakes";

export interface TestHarness {
  app: ReturnType<typeof createApp>;
  httpClient: FakeHttpClient;
  repository: InMemoryNotesRepository;
  deps: AppDependencies;
}

/** Builds a fully wired app with fake infrastructure — no network, no database. */
export function createTestApp(options: AppOptions = {}): TestHarness {
  const httpClient = new FakeHttpClient();
  const repository = new InMemoryNotesRepository();

  const deps: AppDependencies = {
    notesService: new NotesService(repository),
    weatherService: new WeatherService(httpClient),
    cache: new ResponseCache(),
  };

  return { app: createApp(deps, options), httpClient, repository, deps };
}

export const AUTH = { Authorization: "Bearer user-1" };
