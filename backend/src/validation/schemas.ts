import { z } from "zod";

/**
 * Geographic coordinates. Range checks matter: without them out-of-range values
 * are forwarded to the upstream provider and spent as a failed call.
 */
export const coordinatesSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
});

export const weatherQuerySchema = coordinatesSchema;

export const createNoteSchema = z.object({
  title: z.string().min(1).max(255),
  body: z.string().min(1).max(10_000),
});

/** At least one field must be present, or the request is a no-op. */
export const updateNoteSchema = z
  .object({
    title: z.string().min(1).max(255).optional(),
    body: z.string().min(1).max(10_000).optional(),
  })
  .refine((value) => value.title !== undefined || value.body !== undefined, {
    message: "Provide at least one of 'title' or 'body'",
  });

export const noteIdParamSchema = z.object({
  id: z.uuid(),
});

export type WeatherQuery = z.infer<typeof weatherQuerySchema>;
export type CreateNoteBody = z.infer<typeof createNoteSchema>;
export type UpdateNoteBody = z.infer<typeof updateNoteSchema>;
export type NoteIdParam = z.infer<typeof noteIdParamSchema>;
