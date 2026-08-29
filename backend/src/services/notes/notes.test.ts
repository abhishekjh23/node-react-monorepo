import { describe, it, expect, beforeEach } from "vitest";
import { NotesService } from "./index";
import { InMemoryNotesRepository, aNote } from "../../test/fakes";

describe("NotesService", () => {
  let repository: InMemoryNotesRepository;
  let service: NotesService;

  beforeEach(() => {
    repository = new InMemoryNotesRepository();
    service = new NotesService(repository);
  });

  describe("listNotes", () => {
    it("returns only the caller's own notes", async () => {
      repository.seed(aNote({ userId: "user-1", title: "Mine" }));
      repository.seed(aNote({ userId: "user-2", title: "Theirs" }));

      const result = await service.listNotes("user-1");

      expect(result).toMatchObject({ success: true });
      if (!result.success) return;
      expect(result.data.map((n) => n.title)).toEqual(["Mine"]);
    });

    it("maps a persistence outage onto a 503", async () => {
      repository.failNextWith = "unavailable";

      expect(await service.listNotes("user-1")).toMatchObject({
        success: false,
        status: 503,
        error: "Database unavailable",
      });
    });
  });

  describe("createNote", () => {
    it("stores the note against the calling user", async () => {
      const result = await service.createNote({
        userId: "user-1",
        title: "Title",
        body: "Body",
      });

      expect(result).toMatchObject({ success: true });
      if (!result.success) return;
      expect(result.data).toMatchObject({ userId: "user-1", title: "Title" });
    });
  });

  describe("updateNote", () => {
    it("applies a partial patch and leaves other fields alone", async () => {
      const note = aNote({ userId: "user-1", title: "Before", body: "Body" });
      repository.seed(note);

      const result = await service.updateNote(note.id, "user-1", { title: "After" });

      expect(result).toMatchObject({ success: true });
      if (!result.success) return;
      expect(result.data).toMatchObject({ title: "After", body: "Body" });
    });

    it("reports another user's note as 404, not 403", async () => {
      // A 403 would confirm the id exists, which lets a caller enumerate
      // other users' notes.
      const note = aNote({ userId: "user-2" });
      repository.seed(note);

      expect(await service.updateNote(note.id, "user-1", { title: "x" })).toMatchObject({
        success: false,
        status: 404,
        error: "Note not found",
      });
    });
  });

  describe("deleteNote", () => {
    it("removes a note the caller owns", async () => {
      const note = aNote({ userId: "user-1" });
      repository.seed(note);

      expect(await service.deleteNote(note.id, "user-1")).toMatchObject({ success: true });
      expect(await repository.findById(note.id)).toBeNull();
    });

    it("returns 404 for an unknown id", async () => {
      expect(await service.deleteNote(aNote().id, "user-1")).toMatchObject({
        success: false,
        status: 404,
      });
    });

    it("refuses to delete another user's note", async () => {
      const note = aNote({ userId: "user-2" });
      repository.seed(note);

      expect(await service.deleteNote(note.id, "user-1")).toMatchObject({
        success: false,
        status: 404,
      });
      expect(await repository.findById(note.id)).not.toBeNull();
    });
  });
});
