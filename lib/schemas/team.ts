import { z } from "zod";

/**
 * A card on the managing body. Bare fields, no defaults: Zod 4's `.partial()`
 * would fill a default into every PATCH and reset what the form did not send.
 * Defaults live on the model.
 */
const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));

const teamMemberFields = z.object({
  name: z.string().trim().min(1, "is required").max(120),
  role: z.object({
    en: z.string().trim().min(1, "is required").max(160),
    bn: optionalText(160),
    ja: optionalText(160),
  }),
  bio: z
    .object({
      en: optionalText(600),
      bn: optionalText(600),
      ja: optionalText(600),
    })
    .optional(),
  /** Public URL of the uploaded portrait; blank shows a placeholder. */
  photo: z.string().trim().max(600),
  focusX: z.number().min(0).max(100),
  focusY: z.number().min(0).max(100),
  zoom: z.number().min(1).max(3),
  onHome: z.boolean(),
  linkedinUrl: z
    .string()
    .trim()
    .max(300)
    .refine(
      (v) => v === "" || /^https?:\/\/\S+$/i.test(v),
      "must be a web link",
    )
    .optional(),
  email: z.email("must be a valid email").optional().or(z.literal("")),
  order: z.number().int().min(0).max(9999),
  published: z.boolean(),
});

export const teamMemberCreateSchema = teamMemberFields.partial().required({
  name: true,
  role: true,
});
export const teamMemberUpdateSchema = teamMemberFields.partial();

export type TeamMemberCreateInput = z.infer<typeof teamMemberCreateSchema>;
export type TeamMemberUpdateInput = z.infer<typeof teamMemberUpdateSchema>;
