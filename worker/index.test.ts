import { expect, test } from "bun:test";
import PostalMime from "postal-mime";
import worker, { baseAddress, spfPass } from "./index";

test("baseAddress strips Gmail forwarding tags", () => {
  expect(baseAddress("Me+caf_=flights=example.com@gmail.com")).toBe("me@gmail.com");
});

const sender = "me+caf_=flights=example.com@gmail.com";
const headersOf = async (...lines: string[]) =>
  (await PostalMime.parse([...lines, "From: x@ryanair.com", "Subject: x", "", "body"].join("\r\n"))).headers;
// Shape of the header Cloudflare stamps on incoming mail (copied from a real one).
const cloudflare = (spf: string, mailfrom: string) =>
  `Authentication-Results: mx.cloudflare.net;\r\n\tdkim=pass header.d=ryanair.com header.s=s1;\r\n\tspf=none (mx.cloudflare.net: no SPF records found) smtp.helo=mail.google.com;\r\n\tspf=${spf} (mx.cloudflare.net: domain of ${mailfrom} designates 2a00::1 as permitted sender) smtp.mailfrom=${mailfrom};\r\n\tarc=none`;

test("spfPass accepts SPF pass for the envelope sender", async () => {
  expect(spfPass(await headersOf(cloudflare("pass", sender)), sender)).toBe(true);
});

test("spfPass rejects failed SPF, another sender and missing results", async () => {
  expect(spfPass(await headersOf(cloudflare("softfail", sender)), sender)).toBe(false);
  expect(spfPass(await headersOf(cloudflare("pass", "attacker@evil.com")), sender)).toBe(false);
  expect(spfPass(await headersOf(), sender)).toBe(false);
});

test("spfPass ignores forged results below Cloudflare's", async () => {
  const forged = cloudflare("pass", sender);
  expect(spfPass(await headersOf(cloudflare("fail", sender), forged), sender)).toBe(false);
});

test("baseAddress leaves addresses without a tag alone", () => {
  expect(baseAddress("Me@Gmail.com")).toBe("me@gmail.com");
  expect(baseAddress("me@gmail.com+x")).toBe("me@gmail.com+x");
});

test("a forged Gmail forwarding confirmation is rejected, not forwarded", async () => {
  const from = "forwarding-noreply@google.com";
  const raw = [cloudflare("fail", from), `From: ${from}`, "Subject: x", "", "body"].join("\r\n");
  const calls: string[] = [];
  const message = {
    from,
    raw: new Response(raw).body,
    forward: async () => void calls.push("forward"),
    setReject: (reason: string) => void calls.push(`reject: ${reason}`),
  } as unknown as ForwardableEmailMessage;
  const env = { INBOUND_URL: "", INBOUND_SECRET: "", ALLOWED_FROM: "", FORWARD_TO: "me@example.com" };
  await worker.email(message, env, {} as ExecutionContext);
  expect(calls).toEqual(["reject: Sender not authenticated"]);
});
