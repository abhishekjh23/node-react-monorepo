import { useNotes } from "../../hooks/useNotes";
import { NoteForm } from "../../components/NoteForm";
import { NoteList } from "../../components/NoteList";
import { WeatherPanel } from "../../components/WeatherPanel";

export default function NotesPage() {
  const { data: notes, isPending, isError, error } = useNotes();

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold text-ink-900">Notes</h1>
        <WeatherPanel />
      </header>

      <NoteForm />

      {isPending && <p className="text-sm text-ink-400">Loading notes…</p>}
      {isError && <p className="text-sm text-danger-600">{error.message}</p>}
      {notes && <NoteList notes={notes} />}
    </main>
  );
}
