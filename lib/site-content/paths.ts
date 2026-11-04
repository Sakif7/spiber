/**
 * Reading and writing inside the message catalogue by dotted path
 * ("home.hero.taglines.2"). Pure and client-safe. Writes copy only the objects
 * on the path, so the catalogue the module system cached is never mutated.
 */

export function getAt(root: unknown, path: string): unknown {
  let cur = root;
  for (const part of path.split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

export function setAt<T>(root: T, path: string, value: unknown): T {
  const parts = path.split(".");
  const copy = (node: unknown): Record<string, unknown> =>
    (Array.isArray(node)
      ? [...node]
      : { ...(node as object | undefined) }) as unknown as Record<
      string,
      unknown
    >;
  const top = copy(root);
  let cur = top;
  parts.forEach((part, i) => {
    if (i === parts.length - 1) {
      cur[part] = value;
      return;
    }
    const next = copy(cur[part]);
    cur[part] = next;
    cur = next;
  });
  return top as T;
}

/** Is `key` the path itself, or somewhere underneath it? */
export function isUnder(key: string, path: string): boolean {
  return key === path || key.startsWith(`${path}.`);
}
