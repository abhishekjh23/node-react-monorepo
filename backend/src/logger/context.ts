import { AsyncLocalStorage } from "node:async_hooks";

export interface RequestContext {
  requestId: string;
  userId?: string;
}

const storage = new AsyncLocalStorage<RequestContext>();

/**
 * Runs `fn` with a request context that every `logger` call made downstream —
 * however deep — picks up automatically. Using AsyncLocalStorage rather than
 * threading a child logger keeps service and repository signatures free of
 * logging concerns.
 */
export function runWithContext<T>(context: RequestContext, fn: () => T): T {
  return storage.run(context, fn);
}

export function currentContext(): RequestContext | undefined {
  return storage.getStore();
}
