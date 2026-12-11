export type CatalogProblem = { key: string; kind: "missing" | "extra" | "placeholders" };
type TextValues = Readonly<Record<string, string | number | bigint>>;

function collect(value: unknown, path: string, result: Map<string, string>): void {
  if (typeof value === "string" && path && value.trim()) {
    result.set(path, value);
    return;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError(`Invalid message at ${path}`);
  const entries = Object.entries(value);
  if (!entries.length) throw new TypeError(`Empty message group at ${path}`);
  for (const [key, child] of entries) {
    if (!key || key.includes(".")) throw new TypeError(`Ambiguous message key: ${key}`);
    collect(child, path ? `${path}.${key}` : key, result);
  }
}

function messageMap(value: unknown): Map<string, string> {
  const result = new Map<string, string>();
  collect(value, "", result);
  return result;
}

function placeholders(text: string): string {
  return [...new Set([...text.matchAll(/\{([A-Za-z][A-Za-z0-9_]*)\}/g)].map((match) => match[1]))].sort().join("|");
}

/** Validate locale catalogs without coupling the helper to any unfinished page. */
export function compareCatalogs(source: unknown, translated: unknown): CatalogProblem[] {
  const original = messageMap(source);
  const target = messageMap(translated);
  const problems: CatalogProblem[] = [];
  for (const key of [...original.keys()].sort()) {
    if (!target.has(key)) problems.push({ key, kind: "missing" });
    else if (placeholders(original.get(key)!) !== placeholders(target.get(key)!)) problems.push({ key, kind: "placeholders" });
  }
  for (const key of [...target.keys()].sort()) {
    if (!original.has(key)) problems.push({ key, kind: "extra" });
  }
  return problems;
}

/** Plain text only, not ICU/HTML. Render the result as a React text node. */
export function formatText(template: string, values: TextValues): string {
  return template.replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g, (_, key: string) => {
    if (!Object.hasOwn(values, key)) throw new RangeError(`Missing message value: ${key}`);
    const value = values[key];
    if (!["string", "number", "bigint"].includes(typeof value) || (typeof value === "number" && !Number.isFinite(value))) {
      throw new TypeError(`Invalid message value: ${key}`);
    }
    return String(value);
  });
}
