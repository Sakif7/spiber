import { CONTACT, OFFICES, type Office } from "@/lib/contact";

/**
 * The company's public contact details, edited in Company › Website › Company
 * details. Until someone does, `lib/contact.ts` is what shows. Registration and
 * bank details are not here: they print on invoices and stay in that file.
 */
export type CompanyDetails = {
  phone: string;
  email: string;
  salesEmail: string;
  tourismEmail: string;
  whatsapp: string;
  /** Profile address per network; blank sends the icon to the contact page. */
  socials: Record<string, string>;
  offices: Office[];
};

export const DEFAULT_COMPANY: CompanyDetails = {
  phone: CONTACT.phone,
  email: CONTACT.generalEmail,
  salesEmail: CONTACT.salesEmail,
  tourismEmail: "tourism@spibermed.com",
  whatsapp: "+880 1346 092798",
  socials: {},
  offices: OFFICES,
};

/** "+880 1346 092798" → "+8801346092798", for a `tel:` link. */
export function phoneHref(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}
