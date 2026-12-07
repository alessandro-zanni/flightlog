"use client";

import { useRouter } from "next/navigation";
import { queue, type OutboxKind } from "@/lib/outbox";

// A flight form that also works offline: without the network the write goes into the queue
// (lib/outbox.ts), sent by components/offline.tsx when the connection is back.
export function OfflineForm({
  action,
  kind,
  ...props
}: Readonly<{ action: (formData: FormData) => Promise<void>; kind: OutboxKind } & Omit<React.ComponentProps<"form">, "action">>) {
  const router = useRouter();

  async function submit(formData: FormData) {
    const later = () => {
      queue(kind, formData);
      router.push("/");
    };
    if (!navigator.onLine) return later();
    try {
      await action(formData);
    } catch (error) {
      // A failed fetch is a TypeError: no network after all. Anything else is a real error.
      if (!(error instanceof TypeError)) throw error;
      later();
    }
  }

  return <form action={submit} {...props} />;
}
