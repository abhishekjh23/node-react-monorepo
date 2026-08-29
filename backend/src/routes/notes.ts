import { Router } from "express";
import { NotesService } from "../services/notes";
import { asyncHandler } from "../http/async-handler";
import { sendResult } from "../http/send-result";
import { withValidatedRequest, withValidation } from "../validation/validate";
import { createNoteSchema, noteIdParamSchema, updateNoteSchema } from "../validation/schemas";
import { logger } from "../logger";

export function createNotesRouter(notesService: NotesService): Router {
  const router = Router();

  // GET /api/v1/notes — every note belonging to the authenticated user
  router.get(
    "/",
    asyncHandler(async (req, res) => {
      logger.info("GET /api/v1/notes", { userId: req.userId });
      sendResult(res, await notesService.listNotes(req.userId!));
    }),
  );

  // POST /api/v1/notes — create a note
  router.post(
    "/",
    withValidation("body", createNoteSchema, async (body, req, res) => {
      logger.info("POST /api/v1/notes", { userId: req.userId });
      sendResult(res, await notesService.createNote({ ...body, userId: req.userId! }), 201);
    }),
  );

  // PATCH /api/v1/notes/:id — update title, body, or both
  router.patch(
    "/:id",
    withValidatedRequest(
      { params: noteIdParamSchema, body: updateNoteSchema },
      async ({ params, body }, req, res) => {
        logger.info("PATCH /api/v1/notes/:id", { noteId: params.id, userId: req.userId });
        sendResult(res, await notesService.updateNote(params.id, req.userId!, body));
      },
    ),
  );

  // DELETE /api/v1/notes/:id — remove a note
  router.delete(
    "/:id",
    withValidation("params", noteIdParamSchema, async ({ id }, req, res) => {
      logger.info("DELETE /api/v1/notes/:id", { noteId: id, userId: req.userId });
      sendResult(res, await notesService.deleteNote(id, req.userId!));
    }),
  );

  return router;
}
