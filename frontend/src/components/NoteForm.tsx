import { useState, type FormEvent } from "react";
import { useCreateNote } from "../hooks/useNotes";

export function NoteForm() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const createNote = useCreateNote();

  const canSubmit = title.trim() !== "" && body.trim() !== "" && !createNote.isPending;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;

    createNote.mutate(
      { title: title.trim(), body: body.trim() },
      {
        onSuccess: () => {
          setTitle("");
          setBody("");
        },
      },
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-xl border border-ink-400/20 p-4"
    >
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title"
        maxLength={255}
        className="rounded-md border border-ink-400/30 px-3 py-2 text-sm outline-none focus:border-brand-500"
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write something…"
        rows={3}
        className="resize-y rounded-md border border-ink-400/30 px-3 py-2 text-sm outline-none focus:border-brand-500"
      />
      <button
        type="submit"
        disabled={!canSubmit}
        className="self-start rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {createNote.isPending ? "Adding…" : "Add note"}
      </button>
    </form>
  );
}
