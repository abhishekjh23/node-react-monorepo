import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createTestApp, AUTH, TestHarness } from "./test/app";
import { aNote } from "./test/fakes";
import { UpstreamError } from "./http/upstream-error";
import { REQUEST_ID_HEADER } from "./middleware/request-context";

const weatherPayload = {
  latitude: 45.81,
  longitude: 15.98,
  current: {
    time: "2026-08-29T10:00",
    temperature_2m: 24.4,
    wind_speed_10m: 11.2,
    weather_code: 3,
  },
};

describe("app", () => {
  let harness: TestHarness;

  beforeEach(() => {
    harness = createTestApp();
  });

  describe("health", () => {
    it("responds without authentication", async () => {
      const res = await request(harness.app).get("/api/v1/health").expect(200);

      expect(res.body).toEqual({ status: "ok" });
    });

    it("sets helmet's default CSP, unwidened", async () => {
      const res = await request(harness.app).get("/api/v1/health").expect(200);
      const csp = res.headers["content-security-policy"];

      expect(csp).toBeDefined();
      // Scripts stay strict. helmet's own default does allow inline *styles*
      // (`style-src 'self' https: 'unsafe-inline'`), which is not something
      // this app widened — the point is that nothing here relaxes the default
      // to accommodate a docs UI.
      expect(csp).toContain("script-src 'self'");
      expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
      expect(csp).not.toContain("swagger");
    });
  });

  describe("authentication", () => {
    it("rejects a request with no Authorization header", async () => {
      const res = await request(harness.app).get("/api/v1/notes").expect(401);

      expect(res.body.error).toMatch(/Missing Authorization header/);
    });

    it("rejects a malformed Authorization header", async () => {
      await request(harness.app).get("/api/v1/notes").set({ Authorization: "user-1" }).expect(401);
    });

    it("accepts a rejection from a real token verifier", async () => {
      const strict = createTestApp({
        verifyToken: (token) => (token === "good" ? "user-1" : null),
      });

      await request(strict.app)
        .get("/api/v1/notes")
        .set({ Authorization: "Bearer bad" })
        .expect(401);
      await request(strict.app)
        .get("/api/v1/notes")
        .set({ Authorization: "Bearer good" })
        .expect(200);
    });
  });

  describe("request correlation", () => {
    it("echoes a generated request id", async () => {
      const res = await request(harness.app).get("/api/v1/health").expect(200);

      expect(res.headers[REQUEST_ID_HEADER]).toBeDefined();
    });

    it("reuses a safe inbound request id", async () => {
      const res = await request(harness.app)
        .get("/api/v1/health")
        .set(REQUEST_ID_HEADER, "trace-123")
        .expect(200);

      expect(res.headers[REQUEST_ID_HEADER]).toBe("trace-123");
    });

    it("replaces an inbound request id that fails the safe pattern", async () => {
      const unsafe = "id with spaces; and <angle> brackets";

      const res = await request(harness.app)
        .get("/api/v1/health")
        .set(REQUEST_ID_HEADER, unsafe)
        .expect(200);

      // Rejected and replaced with a generated uuid, so nothing unvetted is
      // echoed into a response header or a log line.
      expect(res.headers[REQUEST_ID_HEADER]).not.toBe(unsafe);
      expect(res.headers[REQUEST_ID_HEADER]).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it("rejects an over-long inbound request id", async () => {
      const res = await request(harness.app)
        .get("/api/v1/health")
        .set(REQUEST_ID_HEADER, "a".repeat(200))
        .expect(200);

      expect(res.headers[REQUEST_ID_HEADER]).not.toMatch(/^a+$/);
    });
  });

  describe("notes", () => {
    it("lists only the caller's notes", async () => {
      harness.repository.seed(aNote({ userId: "user-1", title: "Mine" }));
      harness.repository.seed(aNote({ userId: "user-2", title: "Theirs" }));

      const res = await request(harness.app).get("/api/v1/notes").set(AUTH).expect(200);

      expect(res.body.map((n: { title: string }) => n.title)).toEqual(["Mine"]);
    });

    it("creates a note and returns 201", async () => {
      const res = await request(harness.app)
        .post("/api/v1/notes")
        .set(AUTH)
        .send({ title: "Title", body: "Body" })
        .expect(201);

      expect(res.body).toMatchObject({ userId: "user-1", title: "Title", body: "Body" });
    });

    it("rejects a note with no title", async () => {
      const res = await request(harness.app)
        .post("/api/v1/notes")
        .set(AUTH)
        .send({ body: "Body" })
        .expect(400);

      expect(res.body.error).toMatch(/title/);
    });

    it("strips unknown keys rather than forwarding them", async () => {
      const res = await request(harness.app)
        .post("/api/v1/notes")
        .set(AUTH)
        .send({ title: "Title", body: "Body", userId: "user-2", id: "forced-id" })
        .expect(201);

      expect(res.body.userId).toBe("user-1");
      expect(res.body.id).not.toBe("forced-id");
    });

    it("rejects a non-uuid id in the path", async () => {
      await request(harness.app).delete("/api/v1/notes/not-a-uuid").set(AUTH).expect(400);
    });

    it("validates the path before the body", async () => {
      const res = await request(harness.app)
        .patch("/api/v1/notes/not-a-uuid")
        .set(AUTH)
        .send({})
        .expect(400);

      expect(res.body.error).toMatch(/id/);
    });

    it("rejects an empty patch", async () => {
      const note = aNote({ userId: "user-1" });
      harness.repository.seed(note);

      const res = await request(harness.app)
        .patch(`/api/v1/notes/${note.id}`)
        .set(AUTH)
        .send({})
        .expect(400);

      expect(res.body.error).toMatch(/at least one/i);
    });

    it("updates a note the caller owns", async () => {
      const note = aNote({ userId: "user-1", title: "Before" });
      harness.repository.seed(note);

      const res = await request(harness.app)
        .patch(`/api/v1/notes/${note.id}`)
        .set(AUTH)
        .send({ title: "After" })
        .expect(200);

      expect(res.body.title).toBe("After");
    });

    it("hides another user's note behind a 404", async () => {
      const note = aNote({ userId: "user-2" });
      harness.repository.seed(note);

      await request(harness.app).delete(`/api/v1/notes/${note.id}`).set(AUTH).expect(404);
    });

    it("maps a persistence outage onto a 503", async () => {
      harness.repository.failNextWith = "unavailable";

      await request(harness.app).get("/api/v1/notes").set(AUTH).expect(503);
    });
  });

  describe("weather", () => {
    it("returns mapped upstream data", async () => {
      harness.httpClient.queue(weatherPayload);

      const res = await request(harness.app)
        .get("/api/v1/weather?latitude=45.81&longitude=15.98")
        .set(AUTH)
        .expect(200);

      expect(res.body).toMatchObject({ temperature: 24.4, description: "Overcast" });
    });

    it("rejects out-of-range coordinates before calling upstream", async () => {
      await request(harness.app)
        .get("/api/v1/weather?latitude=999&longitude=15.98")
        .set(AUTH)
        .expect(400);

      expect(harness.httpClient.requests).toHaveLength(0);
    });

    it("reports an upstream outage as 502", async () => {
      harness.httpClient.queueError(new UpstreamError("unavailable", "provider down"));

      await request(harness.app)
        .get("/api/v1/weather?latitude=45.81&longitude=15.98")
        .set(AUTH)
        .expect(502);
    });
  });

  describe("response caching", () => {
    it("serves a repeated GET from cache without touching the repository", async () => {
      harness.repository.seed(aNote({ userId: "user-1", title: "Cached" }));

      await request(harness.app).get("/api/v1/notes").set(AUTH).expect(200);

      // Any repository call now would throw, so a second hit proves the cache served it.
      harness.repository.failNextWith = "unavailable";

      const res = await request(harness.app).get("/api/v1/notes").set(AUTH).expect(200);
      expect(res.body[0].title).toBe("Cached");
    });

    it("keeps each user's cache separate", async () => {
      harness.repository.seed(aNote({ userId: "user-1", title: "Mine" }));

      await request(harness.app).get("/api/v1/notes").set(AUTH).expect(200);

      const res = await request(harness.app)
        .get("/api/v1/notes")
        .set({ Authorization: "Bearer user-2" })
        .expect(200);

      expect(res.body).toEqual([]);
    });

    it("invalidates the collection after a successful write", async () => {
      await request(harness.app).get("/api/v1/notes").set(AUTH).expect(200);

      await request(harness.app)
        .post("/api/v1/notes")
        .set(AUTH)
        .send({ title: "New", body: "Body" })
        .expect(201);

      const res = await request(harness.app).get("/api/v1/notes").set(AUTH).expect(200);
      expect(res.body).toHaveLength(1);
    });
  });

  describe("rate limiting", () => {
    it("limits the upstream route and leaves notes alone", async () => {
      const limited = createTestApp({ upstreamRateLimit: 2 });

      limited.httpClient.queue(weatherPayload).queue(weatherPayload);

      const url = "/api/v1/weather?latitude=45.81&longitude=15.98";
      await request(limited.app).get(url).set(AUTH).expect(200);
      await request(limited.app).get(`${url}&n=2`).set(AUTH).expect(200);
      await request(limited.app).get(`${url}&n=3`).set(AUTH).expect(429);

      // The database-backed route shares no bucket with the upstream one.
      await request(limited.app).get("/api/v1/notes").set(AUTH).expect(200);
    });
  });
});
