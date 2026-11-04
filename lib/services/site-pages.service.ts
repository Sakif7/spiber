import type { Model } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { logger } from "@/lib/log";
import { BlogCategory } from "@/lib/models/blogCategory";
import { BlogPost } from "@/lib/models/blogPost";
import { BlogTag } from "@/lib/models/blogTag";
import { Category } from "@/lib/models/category";
import { Course } from "@/lib/models/course";
import { Destination } from "@/lib/models/destination";
import { Doctor } from "@/lib/models/doctor";
import { Enrollment } from "@/lib/models/enrollment";
import { Event } from "@/lib/models/event";
import { GalleryAlbum } from "@/lib/models/galleryAlbum";
import { Hospital } from "@/lib/models/hospital";
import { JobPosting } from "@/lib/models/jobPosting";
import { MedicalCase } from "@/lib/models/medicalCase";
import { Order } from "@/lib/models/order";
import { PaymentRequest } from "@/lib/models/payment-request";
import { Product } from "@/lib/models/product";
import { Quotation } from "@/lib/models/quotation";
import { SalesOrder } from "@/lib/models/salesOrder";
import { Seller } from "@/lib/models/seller";
import { SoftwareProduct } from "@/lib/models/softwareProduct";
import { SoftwarePurchase } from "@/lib/models/softwarePurchase";
import { TreatmentPackage } from "@/lib/models/treatmentPackage";
import {
  SITE_PAGES,
  type SampleKind,
  type SitePage,
} from "@/lib/site-content/pages";

export type EditorPage = {
  id: string;
  label: string;
  group: string;
  path: string;
  /** A real address to open; null when the page needs a record none exists for. */
  href: string | null;
  signedIn: boolean;
};

/** One field of the newest record matching a filter. */
function newest<T>(
  model: Model<T>,
  filter: Record<string, unknown>,
  field: string,
) {
  return async (): Promise<string | null> => {
    const doc = await model
      .findOne(filter, { [field]: 1 })
      .sort({ createdAt: -1 })
      .lean<Record<string, unknown>>()
      .exec();
    let value: unknown = doc;
    for (const part of field.split(".")) {
      value = (value as Record<string, unknown> | null | undefined)?.[part];
    }
    return typeof value === "string" ? value : null;
  };
}

const live = { deletedAt: null };

/** What stands in for each kind of page, looked up once per list. */
const SAMPLES: Record<SampleKind, () => Promise<string | null>> = {
  kartProduct: newest(
    Product,
    { ...live, storefront: "marketplace", status: "active" },
    "slug",
  ),
  kartCategory: newest(
    Category,
    { ...live, storefront: "marketplace" },
    "slug",
  ),
  kartSeller: newest(Seller, { ...live, status: "active" }, "slug"),
  kartOrder: newest(Order, { storefront: "marketplace" }, "orderNumber"),
  medtradeProduct: newest(
    Product,
    { ...live, storefront: "instruments", status: "active" },
    "slug",
  ),
  medtradeCategory: newest(
    Category,
    { ...live, storefront: "instruments" },
    "slug",
  ),
  medtradeOrder: newest(Order, { storefront: "instruments" }, "orderNumber"),
  softwareProduct: newest(
    SoftwareProduct,
    { ...live, status: "active" },
    "slug",
  ),
  softwarePurchase: newest(SoftwarePurchase, {}, "purchaseNumber"),
  course: newest(Course, { ...live, status: "published" }, "slug"),
  // A course and a lesson anyone may open, else its first.
  lesson: async () => {
    const course = await Course.findOne({
      ...live,
      status: "published",
      "modules.lessons.0": { $exists: true },
    })
      .sort({ createdAt: -1 })
      .lean<{
        slug: string;
        modules: { lessons: { id: string; isFreePreview?: boolean }[] }[];
      }>()
      .exec();
    const lessons = course?.modules.flatMap((m) => m.lessons) ?? [];
    const lesson = lessons.find((l) => l.isFreePreview) ?? lessons[0];
    return course && lesson ? `${course.slug}/${lesson.id}` : null;
  },
  enrollment: newest(Enrollment, {}, "enrollmentNumber"),
  certificate: newest(
    Enrollment,
    { certificateId: { $ne: null } },
    "certificateId",
  ),
  blogPost: newest(BlogPost, { ...live, status: "published" }, "slug"),
  blogCategory: newest(BlogCategory, live, "slug"),
  blogTag: newest(BlogTag, live, "slug"),
  career: newest(JobPosting, { ...live, status: "open" }, "slug"),
  event: newest(Event, { ...live, status: "published" }, "slug"),
  gallery: newest(GalleryAlbum, { ...live, status: "published" }, "slug"),
  doctor: newest(Doctor, { ...live, status: "active" }, "slug"),
  hospital: newest(Hospital, { ...live, status: "active" }, "slug"),
  destination: newest(Destination, { ...live, status: "active" }, "slug"),
  tourismPackage: newest(
    TreatmentPackage,
    { ...live, status: "active" },
    "slug",
  ),
  accountOrder: newest(Order, {}, "orderNumber"),
  accountQuotation: newest(Quotation, live, "quotationNumber"),
  accountCase: newest(MedicalCase, live, "caseNumber"),
  invoice: newest(Order, {}, "orderNumber"),
  payLink: newest(PaymentRequest, { status: "open" }, "token"),
  proposal: newest(
    SalesOrder,
    { ...live, "customerAccess.token": { $type: "string" } },
    "customerAccess.token",
  ),
};

async function sampleFor(kind: SampleKind): Promise<string | null> {
  try {
    return await SAMPLES[kind]();
  } catch (err) {
    logger.warn("site pages: sample lookup failed", err);
    return null;
  }
}

/** Fill a pattern's one or more `:parts` from a sample like "a/b". */
function fill(page: SitePage, sample: string | null): string | null {
  if (!page.path.includes(":")) return page.path;
  if (!sample) return null;
  const parts = sample.split("/");
  let i = 0;
  return page.path.replace(/:[a-zA-Z]+/g, () => parts[i++] ?? "");
}

export async function listEditorPages(): Promise<EditorPage[]> {
  await connectToDatabase();
  const kinds = [
    ...new Set(SITE_PAGES.flatMap((p) => (p.sample ? [p.sample] : []))),
  ];
  const samples = new Map(
    await Promise.all(kinds.map(async (k) => [k, await sampleFor(k)] as const)),
  );
  return SITE_PAGES.map((page) => ({
    id: page.id,
    label: page.label,
    group: page.group,
    path: page.path,
    href: fill(page, page.sample ? (samples.get(page.sample) ?? null) : null),
    signedIn: page.signedIn === true,
  }));
}
