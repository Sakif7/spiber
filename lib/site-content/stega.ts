import { isIdentifierField } from "./catalogue";
import { markFor } from "./marks";

export { markFor, readMarks, stripMarks } from "./marks";

/** Links and anchors must stay exactly as written, or they stop working. */
function isAddress(value: string): boolean {
  return /^(\/|#|https?:|mailto:|tel:)/.test(value);
}

/** A deep copy of the catalogue with every display string marked with its path. */
export function markMessages<T>(root: T): T {
  const walk = (node: unknown, path: string): unknown => {
    if (typeof node === "string") {
      return node && !isAddress(node) && !isIdentifierField(path)
        ? node + markFor(path)
        : node;
    }
    if (Array.isArray(node)) {
      return node.map((item, i) => walk(item, `${path}.${i}`));
    }
    if (node && typeof node === "object") {
      return Object.fromEntries(
        Object.entries(node).map(([k, v]) => [
          k,
          // Site data (photos, offices) is not catalogue text.
          !path && k === "__site" ? v : walk(v, path ? `${path}.${k}` : k),
        ]),
      );
    }
    return node;
  };
  return walk(root, "") as T;
}
