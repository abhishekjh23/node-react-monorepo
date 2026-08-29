import type { CreateNoteRequest, Note, UpdateNoteRequest } from "@app/shared";
import type { ApiClient } from "./client";

export const listNotes = (api: ApiClient) => api.fetch<Note[]>("/api/v1/notes");

export const createNote = (api: ApiClient, note: CreateNoteRequest) =>
  api.fetch<Note>("/api/v1/notes", { method: "POST", body: JSON.stringify(note) });

export const updateNote = (api: ApiClient, id: string, patch: UpdateNoteRequest) =>
  api.fetch<Note>(`/api/v1/notes/${id}`, { method: "PATCH", body: JSON.stringify(patch) });

export const deleteNote = (api: ApiClient, id: string) =>
  api.fetch<{ id: string }>(`/api/v1/notes/${id}`, { method: "DELETE" });
