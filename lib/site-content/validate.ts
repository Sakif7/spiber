import { IntlMessageFormat } from "intl-messageformat";

/**
 * What a text may contain before it goes live.
 *
 * Catalogue strings are ICU messages. One that does not parse, or that asks for
 * a value the code never passes, renders as its raw key ("home.hero.title") on
 * the public page, so it is refused here with a sentence a person can act on.
 */

/** The `{name}` and `<tag>` slots in a message. */
export function messageSlots(message: string): string[] {
  const out = new Set<string>();
  type Node = {
    type: number;
    value?: unknown;
    options?: Record<string, { value: Node[] }>;
    children?: Node[];
  };
  const walk = (nodes: Node[]) => {
    for (const n of nodes) {
      // 0 is literal text and 7 is the `#` in a plural; the rest are named.
      if (n.type !== 0 && n.type !== 7 && typeof n.value === "string") {
        out.add(n.value);
      }
      for (const o of Object.values(n.options ?? {})) walk(o.value);
      if (n.children) walk(n.children);
    }
  };
  try {
    walk(new IntlMessageFormat(message, "en").getAst() as unknown as Node[]);
  } catch {
    // Unparseable: no slots to report. `checkMessage` is what refuses it.
  }
  return [...out];
}

/** Null when fine, otherwise what to tell the person typing. */
export function checkMessage(value: string, original: string): string | null {
  try {
    new IntlMessageFormat(value, "en");
  } catch {
    return "This text has a { } or < > the site cannot read. Remove it, or keep it exactly as it was.";
  }
  const allowed = new Set(messageSlots(original));
  const extra = messageSlots(value).filter((s) => !allowed.has(s));
  if (extra.length > 0) {
    const known = [...allowed].map((s) => `{${s}}`).join(", ");
    return `{${extra[0]}} is not something this text can show.${
      known ? ` It can use ${known}.` : ""
    }`;
  }
  return null;
}

/** Only a real address: this is what keeps `javascript:` out of a link. */
export function checkHref(value: string): string | null {
  const href = value.trim();
  if (!/^(\/|#|https?:\/\/|mailto:|tel:)/i.test(href)) {
    return "A link must start with /, https://, mailto: or tel:";
  }
  // Links are read through the same formatter as text, where these mean something.
  return /[\s{}<>]/.test(href)
    ? "A link cannot contain spaces or any of { } < >"
    : null;
}
