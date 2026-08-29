import { Note } from "@app/shared";
import { NotesRepository, NewNote, NotePatch } from "../../repositories/notes";
import { RepositoryError, RepositoryErrorKind } from "../../repositories/errors";
import { ServiceResult, serviceError } from "../../types/result";
import { logger } from "../../logger";

/** Persistence failure kinds → client-facing status codes. */
const STATUS_BY_KIND: Record<RepositoryErrorKind, number> = {
  conflict: 409,
  not_found: 404,
  invalid_reference: 400,
  invalid_input: 400,
  unavailable: 503,
  unknown: 500,
};

const MESSAGE_BY_KIND: Record<RepositoryErrorKind, string> = {
  conflict: "That note already exists",
  not_found: "Note not found",
  invalid_reference: "Referenced record does not exist",
  invalid_input: "One or more fields are invalid",
  unavailable: "Database unavailable",
  unknown: "Internal server error",
};

function toServiceError(err: unknown, context: Record<string, string>): ServiceResult<never> {
  if (err instanceof RepositoryError) {
    const status = STATUS_BY_KIND[err.kind];
    const meta = { ...context, kind: err.kind, error: err.message };

    if (status >= 500) {
      logger.error("Notes persistence error", meta);
    } else {
      logger.warn("Notes persistence error", meta);
    }

    return serviceError(status, MESSAGE_BY_KIND[err.kind]);
  }

  logger.error("Unexpected error in NotesService", {
    ...context,
    error: err instanceof Error ? err.message : String(err),
  });
  return serviceError(500, "Internal server error");
}

/**
 * Business rules for notes: ownership, and the translation of persistence
 * failures into client-facing statuses.
 *
 * The shape to copy for a new resource — a route hands it validated input, it
 * returns a `ServiceResult`, and it never touches Express or Prisma directly.
 */
export class NotesService {
  constructor(private readonly repository: NotesRepository) {}

  public async listNotes(userId: string): Promise<ServiceResult<Note[]>> {
    try {
      return { success: true, data: await this.repository.findByUser(userId) };
    } catch (err) {
      return toServiceError(err, { operation: "listNotes", userId });
    }
  }

  public async createNote(note: NewNote): Promise<ServiceResult<Note>> {
    try {
      return { success: true, data: await this.repository.create(note) };
    } catch (err) {
      return toServiceError(err, { operation: "createNote", userId: note.userId });
    }
  }

  public async updateNote(
    noteId: string,
    userId: string,
    patch: NotePatch,
  ): Promise<ServiceResult<Note>> {
    try {
      const owned = await this.requireOwned(noteId, userId, "updateNote");
      if (!owned.success) return owned;

      return { success: true, data: await this.repository.update(noteId, patch) };
    } catch (err) {
      return toServiceError(err, { operation: "updateNote", noteId, userId });
    }
  }

  public async deleteNote(noteId: string, userId: string): Promise<ServiceResult<{ id: string }>> {
    try {
      const owned = await this.requireOwned(noteId, userId, "deleteNote");
      if (!owned.success) return owned;

      await this.repository.delete(noteId);

      return { success: true, data: { id: noteId } };
    } catch (err) {
      return toServiceError(err, { operation: "deleteNote", noteId, userId });
    }
  }

  /**
   * Ownership check shared by update and delete.
   *
   * A note owned by someone else is reported as 404 rather than 403: a 403
   * confirms the id exists, which lets an attacker enumerate other users'
   * notes. The log line records the real reason.
   */
  private async requireOwned(
    noteId: string,
    userId: string,
    operation: string,
  ): Promise<ServiceResult<Note>> {
    const note = await this.repository.findById(noteId);

    if (!note) {
      logger.warn("Note not found", { operation, noteId, userId });
      return serviceError(404, "Note not found");
    }

    if (note.userId !== userId) {
      logger.warn("Note belongs to another user", {
        operation,
        noteId,
        userId,
        ownerId: note.userId,
      });
      return serviceError(404, "Note not found");
    }

    return { success: true, data: note };
  }
}
