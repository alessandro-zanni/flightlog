import { beforeEach, expect, test } from "bun:test";
import { list, queue, remove, toFormData } from "./outbox";

beforeEach(() => {
  const store = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  } as Storage;
});

test("queue keeps the form's text fields in order, without Next's action fields", () => {
  const form = new FormData();
  form.set("from", "BLQ");
  form.set("$ACTION_ID_abc", "");
  queue("add", form);
  queue("delete", Object.assign(new FormData(), {}));
  const [first, second] = list();
  expect(first.kind).toBe("add");
  expect(first.fields).toEqual({ from: "BLQ" });
  expect(toFormData(first).get("from")).toBe("BLQ");
  expect(second.kind).toBe("delete");
  remove(first.id);
  expect(list().map((e) => e.kind)).toEqual(["delete"]);
});

test("a broken store reads as an empty queue", () => {
  globalThis.localStorage.setItem("flightlog-outbox", "{not json");
  expect(list()).toEqual([]);
});
