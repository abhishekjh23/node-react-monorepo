import { describe, it, expect, vi, afterEach } from "vitest";
import request from "supertest";
import express from "express";
import { ConsoleLogger, runWithContext, currentContext } from "./index";
import { requestContext, attachUserToContext } from "../middleware/request-context";

/**
 * The exported `logger` singleton reads LOG_LEVEL at import time, and the test
 * env sets it to "silent". These tests construct their own ConsoleLogger and
 * capture what it writes.
 */
function captureConsole() {
  const lines: string[] = [];
  const spy = vi.spyOn(console, "log").mockImplementation((line: string) => void lines.push(line));
  return { lines, spy };
}

describe("logger context", () => {
  afterEach(() => vi.restoreAllMocks());

  it("merges the ambient request context into a log line", () => {
    const { lines } = captureConsole();
    const verbose = new ConsoleLogger("debug");

    runWithContext({ requestId: "req-1", userId: "user-1" }, () => {
      verbose.info("something happened", { extra: true });
    });

    expect(JSON.parse(lines[0])).toMatchObject({
      level: "info",
      message: "something happened",
      requestId: "req-1",
      userId: "user-1",
      extra: true,
    });
  });

  it("emits one JSON object per line", () => {
    const { lines } = captureConsole();
    const verbose = new ConsoleLogger("debug");

    verbose.info("no context here");

    expect(() => JSON.parse(lines[0])).not.toThrow();
    expect(JSON.parse(lines[0])).not.toHaveProperty("requestId");
  });

  it("does not let caller metadata overwrite the log message", () => {
    const { lines } = captureConsole();
    const verbose = new ConsoleLogger("debug");

    // The easy mistake: passing an error's own `message` through as metadata.
    verbose.info("Upstream request failed", { message: "connection reset", kind: "unavailable" });

    const parsed = JSON.parse(lines[0]);
    expect(parsed.message).toBe("Upstream request failed");
    expect(parsed["meta.message"]).toBe("connection reset");
    expect(parsed.kind).toBe("unavailable");
  });

  it("keeps context isolated between concurrent requests", async () => {
    const seen: Array<Record<string, unknown>> = [];

    const app = express();
    app.use(requestContext);
    app.get("/:user", (req, res, next) => {
      req.userId = req.params.user;
      attachUserToContext(req, res, next);
    });
    app.get("/:user", async (req, res) => {
      // Yield, so the two in-flight requests interleave.
      await new Promise((resolve) => setTimeout(resolve, 10));
      seen.push({ ...currentContext() });
      res.json({ ok: true });
    });

    await Promise.all([request(app).get("/alice"), request(app).get("/bob")]);

    const users = seen.map((c) => c.userId).sort();
    expect(users).toEqual(["alice", "bob"]);
    expect(new Set(seen.map((c) => c.requestId)).size).toBe(2);
  });
});
