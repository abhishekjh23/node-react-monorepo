import { Note } from "@app/shared";
import { PrismaClient } from "@prisma/client";
import {
  PrismaClientInitializationError,
  PrismaClientKnownRequestError,
  PrismaClientRustPanicError,
  PrismaClientUnknownRequestError,
  PrismaClientValidationError,
} from "@prisma/client/runtime/library";
import { RepositoryError } from "./errors";

export interface NewNote {
  userId: string;
  title: string;
  body: string;
}

export interface NotePatch {
  title?: string;
  body?: string;
}

/**
 * Data access for notes. Returns domain objects or throws `RepositoryError` —
 * it knows nothing about HTTP status codes.
 */
export interface NotesRepository {
  findByUser(userId: string): Promise<Note[]>;
  findById(id: string): Promise<Note | null>;
  create(note: NewNote): Promise<Note>;
  update(id: string, patch: NotePatch): Promise<Note>;
  delete(id: string): Promise<void>;
}

interface NoteRow {
  id: string;
  userId: string;
  title: string;
  body: string;
  createdAt: Date;
  updatedAt: Date;
}

function toDomain(row: NoteRow): Note {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Maps a caught Prisma error onto the persistence-level error taxonomy. */
function toRepositoryError(err: unknown): RepositoryError {
  if (err instanceof PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002":
        return new RepositoryError("conflict", "Unique constraint violation", err);
      case "P2025":
        return new RepositoryError("not_found", "Record not found", err);
      case "P2003":
        return new RepositoryError("invalid_reference", "Foreign key constraint failed", err);
      case "P2000":
        return new RepositoryError("invalid_input", "Input value too long", err);
      case "P2012":
        return new RepositoryError("invalid_input", "Missing required value", err);
      case "P2014":
        return new RepositoryError("invalid_input", "Required relation violation", err);
      default:
        return new RepositoryError("unknown", `Prisma error ${err.code}: ${err.message}`, err);
    }
  }

  if (err instanceof PrismaClientValidationError) {
    return new RepositoryError("invalid_input", "Invalid database query", err);
  }

  if (err instanceof PrismaClientInitializationError) {
    return new RepositoryError("unavailable", "Database unavailable", err);
  }

  if (err instanceof PrismaClientUnknownRequestError) {
    return new RepositoryError("unknown", "Unknown database error", err);
  }

  if (err instanceof PrismaClientRustPanicError) {
    return new RepositoryError("unknown", "Database engine panic", err);
  }

  const message = err instanceof Error ? err.message : "Unexpected persistence error";
  return new RepositoryError("unknown", message, err);
}

async function run<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (err) {
    throw toRepositoryError(err);
  }
}

export class PrismaNotesRepository implements NotesRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public findByUser(userId: string): Promise<Note[]> {
    return run(async () => {
      const rows = await this.prisma.note.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
      });
      return rows.map(toDomain);
    });
  }

  public findById(id: string): Promise<Note | null> {
    return run(async () => {
      const row = await this.prisma.note.findUnique({ where: { id } });
      return row ? toDomain(row) : null;
    });
  }

  public create(note: NewNote): Promise<Note> {
    return run(async () => toDomain(await this.prisma.note.create({ data: note })));
  }

  public update(id: string, patch: NotePatch): Promise<Note> {
    return run(async () => toDomain(await this.prisma.note.update({ where: { id }, data: patch })));
  }

  public delete(id: string): Promise<void> {
    return run(async () => {
      await this.prisma.note.delete({ where: { id } });
    });
  }
}
