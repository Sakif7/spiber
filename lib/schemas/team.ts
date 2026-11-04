import { z } from "zod";

/**
 * A card on the managing body. The whole list is one draftable value in
 * `site_content` (`data:team`), so publishing and undo work on it like everything
 * else on the website.
 */
const optionalText = (max: number) => z.string().trim().max(max);

export const teamPersonSchema = z.object({
  id: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1, "is required").max(120),
  role: z.object({
    en: z.string().trim().min(1, "is required").max(160),
    bn: optionalText(160),
    ja: optionalText(160),
  }),
  bio: z.object({
    en: optionalText(600),
    bn: optionalText(600),
    ja: optionalText(600),
  }),
  /** Public URL of the portrait; blank shows a placeholder. */
  photo: z.string().trim().max(600),
  focusX: z.number().min(0).max(100),
  focusY: z.number().min(0).max(100),
  zoom: z.number().min(1).max(3),
  /** On the home page as well as the Managing Body page. */
  onHome: z.boolean(),
  /** Off keeps the record but shows it nowhere. */
  visible: z.boolean(),
  linkedinUrl: z
    .string()
    .trim()
    .max(300)
    .refine(
      (v) => v === "" || /^https?:\/\/\S+$/i.test(v),
      "must be a web link",
    ),
  email: z.email("must be a valid email").or(z.literal("")),
});

export const teamListSchema = z.object({
  people: z.array(teamPersonSchema).max(60),
});

export type TeamPerson = z.infer<typeof teamPersonSchema>;
