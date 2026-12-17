// Where to go after signing in: only back to a pending OAuth consent, never to an address the link brings along.
export const consentPath = (next: unknown) =>
  typeof next === "string" && /^\/oauth\/consent\?authorization_id=[\w-]{1,128}$/.test(next) ? next : undefined;
