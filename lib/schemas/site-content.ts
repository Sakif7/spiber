import { z } from "zod";

/** Input for Company › Website. Super-admin only; see the routes. */

const KEY = z.string().trim().min(1).max(200);

/** An absent locale keeps what it had; a blank one is emptied on purpose. */
const localeText = z.string().max(5000).optional();

export const siteContentSaveSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("text"),
    key: KEY,
    values: z.object({ en: localeText, bn: localeText, ja: localeText }),
  }),
  z.object({
    kind: z.literal("list"),
    key: KEY,
    /** Per locale; the service checks the shape against the list. */
    values: z.object({
      en: z.array(z.unknown()).max(100),
      bn: z.array(z.unknown()).max(100).optional(),
      ja: z.array(z.unknown()).max(100).optional(),
    }),
  }),
  z.object({
    kind: z.literal("image"),
    key: KEY,
    /** Blank goes back to the original photo. */
    src: z
      .string()
      .trim()
      .max(600)
      .refine((v) => v === "" || /^(\/|https:\/\/)/.test(v), "must be a photo"),
  }),
]);
export type SiteContentSaveInput = z.infer<typeof siteContentSaveSchema>;

const localized = (max: number) =>
  z.object({
    en: z.string().trim().min(1, "is required").max(max),
    bn: z.string().trim().max(max).default(""),
    ja: z.string().trim().max(max).optional(),
  });

const optionalLink = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "must be a web link");

export const companyDetailsSchema = z.object({
  phone: z.string().trim().min(1, "is required").max(40),
  email: z.email("must be a valid email"),
  salesEmail: z.email("must be a valid email"),
  tourismEmail: z.email("must be a valid email"),
  whatsapp: z.string().trim().max(40),
  socials: z.record(z.string().trim().max(40), optionalLink),
  offices: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(40),
        shortName: localized(80),
        name: localized(160),
        address: localized(400),
        hours: localized(120),
        phone: z.string().trim().min(1, "is required").max(40),
        email: z.email("must be a valid email"),
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
        zoom: z.number().int().min(1).max(20).optional(),
        mapsQuery: z.string().trim().min(1, "is required").max(300),
        showMap: z.boolean().optional(),
      }),
    )
    .min(1, "keep at least one office")
    .max(12),
});
export type CompanyDetailsInput = z.infer<typeof companyDetailsSchema>;

export const siteSectionsSchema = z.object({
  page: z.string().trim().min(1).max(80),
  sections: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(40),
        visible: z.boolean(),
      }),
    )
    .max(30),
});
