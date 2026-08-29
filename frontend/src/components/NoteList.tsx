import type { Note } from "@app/shared";
import { useDeleteNote } from "../hooks/useNotes";

export function NoteList({ notes }: { notes: Note[] }) {
  const deleteNote = useDeleteNote();

  if (notes.length === 0) {
    return <p className="text-sm text-ink-400">No notes yet.</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {notes.map((note) => (
        <li
          key={note.id}
          className="flex items-start justify-between gap-4 rounded-xl border border-ink-400/20 p-4"
        >
          <div className="min-w-0">
            <h2 className="truncate font-medium text-ink-900">{note.title}</h2>
            <p className="mt-1 whitespace-pre-wrap text-sm text-ink-600">{note.body}</p>
            <time className="mt-2 block text-xs text-ink-400" dateTime={note.createdAt}>
              {new Date(note.createdAt).toLocaleString()}
            </time>
          </div>
          <button
            onClick={() => deleteNote.mutate(note)}
            disabled={deleteNote.isPending}
            className="shrink-0 rounded-md px-2 py-1 text-sm text-ink-400 hover:bg-danger-100 hover:text-danger-600 disabled:opacity-40"
            aria-label={`Delete ${note.title}`}
          >
            Delete
          </button>
        </li>
      ))}
    </ul>
  );
}
