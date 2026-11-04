/**
 * What the website editor (the panel) and its preview frame say to each other.
 * Same origin only; each side checks the sender before listening.
 */
export const EDITOR_CHANNEL = "spiber-site-editor";

export type FrameMode = "edit" | "browse";

type InSection = { section: string | null; sectionLabel: string | null };

export type Selection =
  | ({ kind: "text"; keys: string[] } & InSection)
  | ({ kind: "image"; slot: string } & InSection)
  | ({ kind: "company" } & InSection)
  | ({ kind: "team"; id: string } & InSection)
  | ({ kind: "record"; label: string; href: string } & InSection)
  | ({ kind: "section" } & InSection)
  /** A click on something with nothing to edit behind it. */
  | ({ kind: "other" } & InSection);

export type MarkedText = {
  key: string;
  text: string;
  /** The browser tab and search results, rather than the page itself. */
  head: boolean;
};

export type ToFrame =
  | { type: "mode"; mode: FrameMode }
  | { type: "refresh" }
  | { type: "patch-text"; key: string; prev: string; next: string }
  | { type: "reveal"; key?: string; section?: string }
  | { type: "clear" }
  | { type: "collect"; section?: string };

export type FromFrame =
  | { type: "ready"; path: string; locale: string; title: string }
  | { type: "selected"; selection: Selection }
  | { type: "cleared" }
  /** The page tried to send something, and the preview stopped it. */
  | { type: "blocked" }
  | { type: "texts"; items: MarkedText[]; section?: string };

type Envelope<T> = T & { channel: typeof EDITOR_CHANNEL };

export function isEditorMessage<T>(data: unknown): data is Envelope<T> {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as { channel?: unknown }).channel === EDITOR_CHANNEL
  );
}

export function postTo(target: Window, message: ToFrame | FromFrame): void {
  target.postMessage(
    { channel: EDITOR_CHANNEL, ...message },
    window.location.origin,
  );
}
