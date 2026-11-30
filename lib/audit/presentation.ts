/** Bound stored snapshots and remove credentials before rendering any details. */
const SENSITIVE =
  /password|passwd|(^|_)pass($|_)|smtp.?pass|imap.?pass|token|secret|credential|authorization|cookie|private.?key|access.?key|api.?key|storage.?key|connection.?string|mongodb.?uri/i;

export function auditSnapshot(value: unknown): unknown {
  const budget = { nodes: 1000, characters: 128_000 };
  return snapshot(value, 0, budget);
}

function snapshot(
  value: unknown,
  depth: number,
  budget: { nodes: number; characters: number },
): unknown {
  if (value === null || value === undefined) return value;
  if (depth > 8) return "[Nested data omitted]";
  if (--budget.nodes < 0 || budget.characters <= 0)
    return "[More data omitted]";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") {
    const limit = Math.min(8000, budget.characters);
    budget.characters -= Math.min(value.length, limit);
    return value.length > limit
      ? `${value.slice(0, limit)} [shortened]`
      : value;
  }
  if (Array.isArray(value)) {
    const items = value
      .slice(0, 100)
      .map((item) => snapshot(item, depth + 1, budget));
    if (value.length > 100)
      items.push(`[${value.length - 100} more items omitted]`);
    return items;
  }
  if (typeof value === "object") {
    // ObjectIds are values, rather than documents with a binary buffer to show.
    if ("toHexString" in value && typeof value.toHexString === "function") {
      return value.toHexString();
    }
    const entries = Object.entries(value);
    const result = Object.fromEntries(
      entries
        .slice(0, 100)
        .map(([key, item]) => [
          key,
          SENSITIVE.test(key)
            ? "[Redacted]"
            : snapshot(item, depth + 1, budget),
        ]),
    );
    if (entries.length > 100) result["[More fields]"] = "Omitted";
    return result;
  }
  return value;
}

export function auditValue(value: unknown): string {
  return value === undefined
    ? "Not recorded"
    : (JSON.stringify(value, null, 2) ?? String(value));
}

export type AuditChange = { field: string; before: unknown; after: unknown };

/** Inputs must already be sanitized; arrays remain whole to keep comparisons readable. */
export function auditChanges(before: unknown, after: unknown): AuditChange[] {
  const changes: AuditChange[] = [];
  const object = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === "object" && !Array.isArray(value);
  function visit(a: unknown, b: unknown, field: string) {
    if (object(a) && object(b)) {
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
        visit(a[key], b[key], field ? `${field}.${key}` : key);
      }
    } else if (JSON.stringify(a) !== JSON.stringify(b)) {
      changes.push({ field: field || "Value", before: a, after: b });
    }
  }
  visit(before, after, "");
  return changes;
}
