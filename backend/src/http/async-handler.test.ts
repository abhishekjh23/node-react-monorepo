import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { asyncHandler } from "./async-handler";
import { errorMiddleware } from "../middleware/error";

/**
 * Express 4 does not forward rejections from bare `async` handlers, so an
 * unwrapped throw leaves the request hanging. These tests pin the wrapper that
 * routes the rejection to `errorMiddleware` instead.
 */
describe("asyncHandler", () => {
  function appWith(handler: express.RequestHandler) {
    const app = express();
    app.get("/boom", handler);
    app.use(errorMiddleware);
    return app;
  }

  it("forwards a rejected promise to the error middleware", async () => {
    const app = appWith(
      asyncHandler(async () => {
        throw new Error("kaboom");
      }),
    );

    await request(app).get("/boom").expect(500, { error: "Internal server error" });
  });

  it("forwards a synchronous throw from an async handler", async () => {
    const app = appWith(
      asyncHandler(() => {
        throw new Error("kaboom");
      }),
    );

    await request(app).get("/boom").expect(500, { error: "Internal server error" });
  });

  it("leaves successful responses untouched", async () => {
    const app = appWith(
      asyncHandler(async (_req, res) => {
        res.json({ ok: true });
      }),
    );

    await request(app).get("/boom").expect(200, { ok: true });
  });
});
