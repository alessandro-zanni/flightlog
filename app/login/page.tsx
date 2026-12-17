import Link from "next/link";
import { signIn } from "@/app/actions";
import { Arrow, Plane, Plate } from "@/components/pictograms";
import { consentPath } from "@/lib/consent";
import { getI18n } from "@/lib/i18n";

// Reads the session on every request: blocking on the server is fine for a personal app.
export const instant = false;

const label = "mb-1.5 block text-sm font-medium text-muted";

export default async function LoginPage({ searchParams }: Readonly<PageProps<"/login">>) {
  const [{ error, next }, { t }] = await Promise.all([searchParams, getI18n()]);
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <form action={signIn} className="card flex w-full max-w-sm flex-col gap-4 p-6 sm:p-8">
        <div className="mb-2 flex flex-col items-center gap-4 text-center">
          <Plate className="size-16">
            <Plane className="size-9" />
          </Plate>
          <h1 className="text-4xl leading-none font-semibold tracking-tight">Flightlog</h1>
        </div>
        <label>
          <span className={label}>{t.email}</span>
          <input className="field" name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          <span className={label}>{t.password}</span>
          <input className="field" name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && (
          <p role="alert" className="rounded-2xl bg-alert-soft px-4 py-3 font-medium text-alert">
            {t.wrongLogin}
          </p>
        )}
        {consentPath(next) && <input type="hidden" name="next" value={consentPath(next)} />}
        <button type="submit" className="mt-2 flex items-center justify-center gap-3 rounded-full bg-ink px-4 py-4 text-lg font-medium text-white transition-colors hover:bg-ink/85">
          {t.signIn}
          <Arrow className="size-5" />
        </button>
      </form>
      <Link href="/privacy" className="mt-6 text-sm text-muted underline underline-offset-4 hover:text-ink">{t.privacy}</Link>
    </main>
  );
}
