import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { decideAuthorization } from "@/app/actions";
import { BackLink } from "@/app/flights/flight-form";
import { Plane, Plate } from "@/components/pictograms";
import { getI18n } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";

// Reads the session on every request: blocking on the server is fine for a personal app.
export const instant = false;

export const metadata: Metadata = { title: "Flightlog · Claude" };

// Consent of Supabase's OAuth server: Claude sends the owner here to connect its connector (app/api/mcp).
// The proxy has already sent whoever is signed out to /login, and back here after.
export default async function ConsentPage({ searchParams }: Readonly<PageProps<"/oauth/consent">>) {
  const [{ authorization_id: id }, { t }] = await Promise.all([searchParams, getI18n()]);
  const supabase = await createClient();
  const { data } = typeof id === "string" ? await supabase.auth.oauth.getAuthorizationDetails(id) : { data: null };
  // Already approved before: straight back to the client.
  if (data && !("authorization_id" in data)) redirect(data.redirect_url);

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <div className="card flex w-full max-w-sm flex-col gap-4 p-6 text-center sm:p-8">
        <Plate className="mx-auto size-16">
          <Plane className="size-9" />
        </Plate>
        {data ? (
          <>
            <h1 className="text-4xl leading-none font-semibold tracking-tight text-balance">{t.connectTitle.replace("{client}", data.client.name)}</h1>
            <p className="text-muted">{t.connectScope}</p>
            <p className="text-sm break-words text-muted">
              {t.connectReturn} <span className="text-ink">{new URL(data.redirect_uri).host}</span>
            </p>
            <form action={decideAuthorization} className="mt-2 flex flex-col gap-2">
              <input type="hidden" name="authorization_id" value={data.authorization_id} />
              <button type="submit" name="decision" value="approve" className="rounded-full bg-ink px-4 py-4 text-lg font-medium text-white transition-colors hover:bg-ink/85">
                {t.connectAllow}
              </button>
              <button type="submit" name="decision" value="deny" className="rounded-full px-4 py-3 font-medium text-muted transition-colors hover:text-ink">
                {t.connectDeny}
              </button>
            </form>
          </>
        ) : (
          <>
            <p role="alert" className="rounded-2xl bg-alert-soft px-4 py-3 font-medium text-alert">{t.connectExpired}</p>
            <div className="mx-auto"><BackLink href="/" label={t.back} /></div>
          </>
        )}
      </div>
    </main>
  );
}
