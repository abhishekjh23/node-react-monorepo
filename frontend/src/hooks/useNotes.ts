import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateNoteRequest, Note, UpdateNoteRequest } from "@app/shared";
import { useApi } from "./useApi";
import { createNote, deleteNote, listNotes, updateNote } from "../api/notes";
import { useSnackbar } from "../stores/snackbarProvider";

const NOTES_KEY = ["notes"] as const;

export function useNotes() {
  const api = useApi();

  return useQuery({
    queryKey: NOTES_KEY,
    queryFn: () => listNotes(api!),
    // The token resolves asynchronously; without this the first render fires a
    // request with no Authorization header and takes a 401.
    enabled: api !== null,
  });
}

/** Shared wiring for the three mutations: invalidate on success, toast on failure. */
function useNoteMutation<TVariables, TData>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  enabled: boolean,
) {
  const queryClient = useQueryClient();
  const { notify } = useSnackbar();

  return useMutation({
    mutationFn: async (variables: TVariables) => {
      if (!enabled) throw new Error("Not ready");
      return mutationFn(variables);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: NOTES_KEY }),
    onError: (error: Error) => notify(error.message, "error"),
  });
}

export function useCreateNote() {
  const api = useApi();
  return useNoteMutation((note: CreateNoteRequest) => createNote(api!, note), api !== null);
}

export function useUpdateNote() {
  const api = useApi();
  return useNoteMutation(
    ({ id, patch }: { id: string; patch: UpdateNoteRequest }) => updateNote(api!, id, patch),
    api !== null,
  );
}

export function useDeleteNote() {
  const api = useApi();
  return useNoteMutation((note: Note) => deleteNote(api!, note.id), api !== null);
}
