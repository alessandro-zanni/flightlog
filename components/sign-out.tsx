"use client";

import { signOut } from "@/app/actions";
import { clearOfflineCopy } from "./offline";

// The offline copy goes with the session.
export function SignOut({ label }: Readonly<{ label: string }>) {
  return (
    <form action={signOut} onSubmit={() => void clearOfflineCopy()}>
      <button type="submit" className="text-sm text-muted hover:text-ink">{label}</button>
    </form>
  );
}
