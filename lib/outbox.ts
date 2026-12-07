// Flight writes made offline, kept on the phone until the network returns (components/offline.tsx
// sends them). localStorage is enough: a few small entries. It can be missing or throw (private
// mode): then the queue is simply empty.
export type OutboxKind = "add" | "update" | "delete";
export type OutboxEntry = { id: string; kind: OutboxKind; fields: Record<string, string>; at: string };

const KEY = "flightlog-outbox";

export function list(): OutboxEntry[] {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(KEY) ?? "[]") as OutboxEntry[];
  } catch {
    return [];
  }
}

function save(entries: OutboxEntry[]) {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(entries));
  } catch {
    // Storage full or blocked: nothing else to do.
  }
}

export function queue(kind: OutboxKind, formData: FormData) {
  const fields: Record<string, string> = {};
  formData.forEach((value, key) => {
    // Next adds its own `$ACTION_*` fields to a server action form: they are not flight data.
    if (typeof value === "string" && !key.startsWith("$ACTION")) fields[key] = value;
  });
  save([...list(), { id: crypto.randomUUID(), kind, fields, at: new Date().toISOString() }]);
  globalThis.dispatchEvent?.(new Event("outbox"));
}

export function remove(id: string) {
  save(list().filter((e) => e.id !== id));
}

export function toFormData(entry: OutboxEntry) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entry.fields)) formData.set(key, value);
  return formData;
}
