import { currentContext } from "./context";

export type LogLevel = "debug" | "info" | "warn" | "error" | "silent";

const LEVEL_SEVERITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  silent: 4,
};

function shouldLog(current: LogLevel, message: LogLevel): boolean {
  return LEVEL_SEVERITY[message] >= LEVEL_SEVERITY[current];
}

export interface Logger {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
  debug(message: string, meta?: Record<string, unknown>): void;
}

/**
 * Emits one JSON object per line, so a log aggregator can index the fields —
 * correlation IDs are only useful if something can query them.
 *
 * The request context (id, user) is merged in automatically; call sites never
 * have to pass it.
 */
/** Log-line fields that caller metadata must not overwrite. */
const RESERVED_FIELDS = ["level", "time", "message"] as const;

/**
 * Flattens context and metadata into one line. A caller passing a reserved key
 * (`{ message: err.message }` is the easy mistake) would otherwise silently
 * replace the log message, so such keys are renamed rather than dropped.
 */
function buildLine(
  level: Exclude<LogLevel, "silent">,
  message: string,
  meta?: Record<string, unknown>,
): Record<string, unknown> {
  const line: Record<string, unknown> = {
    level,
    time: new Date().toISOString(),
    message,
  };

  for (const [key, value] of Object.entries({ ...currentContext(), ...meta })) {
    line[RESERVED_FIELDS.includes(key as (typeof RESERVED_FIELDS)[number]) ? `meta.${key}` : key] =
      value;
  }

  return line;
}

export class ConsoleLogger implements Logger {
  constructor(private readonly level: LogLevel) {}

  private write(
    level: Exclude<LogLevel, "silent">,
    message: string,
    meta?: Record<string, unknown>,
  ) {
    if (!shouldLog(this.level, level)) {
      return;
    }

    const line = JSON.stringify(buildLine(level, message, meta));

    if (level === "error") {
      console.error(line);
    } else if (level === "warn") {
      console.warn(line);
    } else {
      console.log(line);
    }
  }

  info(message: string, meta?: Record<string, unknown>) {
    this.write("info", message, meta);
  }

  warn(message: string, meta?: Record<string, unknown>) {
    this.write("warn", message, meta);
  }

  error(message: string, meta?: Record<string, unknown>) {
    this.write("error", message, meta);
  }

  debug(message: string, meta?: Record<string, unknown>) {
    this.write("debug", message, meta);
  }
}

function resolveLogLevel(): LogLevel {
  const raw = process.env.LOG_LEVEL?.toLowerCase();
  if (raw === "debug" || raw === "info" || raw === "warn" || raw === "error" || raw === "silent") {
    return raw;
  }
  return "info";
}

export const logger: Logger = new ConsoleLogger(resolveLogLevel());
