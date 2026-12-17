import { expect, test } from "bun:test";
import { consentPath } from "./consent";

test("sign in returns only to a pending consent", () => {
  expect(consentPath("/oauth/consent?authorization_id=abc-123_X")).toBe("/oauth/consent?authorization_id=abc-123_X");
  for (const bad of ["//evil.example", "https://evil.example/oauth/consent?authorization_id=a", "/oauth/consent?authorization_id=a&next=//evil", "/oauth/consent?authorization_id=a\n", "/oauth/consent", "/", null, undefined]) {
    expect(consentPath(bad)).toBeUndefined();
  }
});
