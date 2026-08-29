import { Note } from "@app/shared";
import { randomUUID } from "node:crypto";
import { HttpClient, HttpRequest } from "../http/client";
import { NotesRepository, NewNote, NotePatch } from "../repositories/notes";
import { RepositoryError, RepositoryErrorKind } from "../repositories/errors";

/**
 * In-memory notes store. Implements the same interface as the Prisma-backed
 * repository, so a test can run the whole app without a database.
 */
export class InMemoryNotesRepository implements NotesRepository {
  private rows: Note[] = [];

  /** Forces the next repository call to fail, to exercise error mapping. */
  public failNextWith: RepositoryErrorKind | null = null;

  public seed(note: Note): this {
    this.rows.push(note);
    return this;
  }

  private guard(): void {
    if (this.failNextWith) {
      const kind = this.failNextWith;
      this.failNextWith = null;
      throw new RepositoryError(kind, `forced ${kind}`);
    }
  }

  public async findByUser(userId: string): Promise<Note[]> {
    this.guard();
    return this.rows
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public async findById(id: string): Promise<Note | null> {
    this.guard();
    return this.rows.find((r) => r.id === id) ?? null;
  }

  public async create(note: NewNote): Promise<Note> {
    this.guard();

    const now = new Date().toISOString();
    const row: Note = { id: randomUUID(), createdAt: now, updatedAt: now, ...note };

    this.rows.push(row);
    return row;
  }

  public async update(id: string, patch: NotePatch): Promise<Note> {
    this.guard();
    const index = this.rows.findIndex((r) => r.id === id);

    if (index === -1) {
      throw new RepositoryError("not_found", "Record not found");
    }

    const updated: Note = { ...this.rows[index], ...patch, updatedAt: new Date().toISOString() };
    this.rows[index] = updated;
    return updated;
  }

  public async delete(id: string): Promise<void> {
    this.guard();
    const index = this.rows.findIndex((r) => r.id === id);

    if (index === -1) {
      throw new RepositoryError("not_found", "Record not found");
    }
    this.rows.splice(index, 1);
  }
}

/** Builds a note without making every test spell out all six fields. */
export function aNote(overrides: Partial<Note> = {}): Note {
  const now = new Date().toISOString();

  return {
    id: randomUUID(),
    userId: "user-1",
    title: "A note",
    body: "Body text",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

/** Records outgoing requests and replays queued responses. */
export class FakeHttpClient implements HttpClient {
  public readonly requests: HttpRequest[] = [];
  private responses: Array<unknown | Error> = [];

  public queue(response: unknown): this {
    this.responses.push(response);
    return this;
  }

  public queueError(error: Error): this {
    this.responses.push(error);
    return this;
  }

  public async request<T>(request: HttpRequest): Promise<T> {
    this.requests.push(request);
    const next = this.responses.shift();

    if (next === undefined) {
      throw new Error(`FakeHttpClient: no queued response for ${request.method} ${request.url}`);
    }
    if (next instanceof Error) {
      throw next;
    }

    return next as T;
  }
}
