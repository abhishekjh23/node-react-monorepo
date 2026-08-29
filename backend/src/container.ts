import { PrismaClient } from "@prisma/client";
import { FetchHttpClient, HttpClient } from "./http/client";
import { ResponseCache } from "./middleware/caching";
import { PrismaNotesRepository } from "./repositories/notes";
import { NotesService } from "./services/notes";
import { WeatherService } from "./services/weather";

/**
 * Everything `createApp` needs. Tests build this by hand with fakes; production
 * builds it from real infrastructure in `createDependencies`.
 */
export interface AppDependencies {
  notesService: NotesService;
  weatherService: WeatherService;
  cache: ResponseCache;
}

export interface Infrastructure {
  prisma: PrismaClient;
  httpClient: HttpClient;
}

/**
 * Composition root: the only place that constructs real infrastructure.
 *
 * Every seam is overridable, so a test can substitute one piece without
 * standing up the rest.
 */
export function createDependencies(
  infrastructure?: Partial<Infrastructure>,
): AppDependencies & Infrastructure {
  const prisma = infrastructure?.prisma ?? new PrismaClient();
  // One client per provider. A provider needing credentials gets them here,
  // via `baseHeaders`, along with its own `classify` for its status semantics.
  const httpClient = infrastructure?.httpClient ?? new FetchHttpClient();

  return {
    prisma,
    httpClient,
    notesService: new NotesService(new PrismaNotesRepository(prisma)),
    weatherService: new WeatherService(httpClient),
    cache: new ResponseCache(),
  };
}
