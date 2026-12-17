import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { consentPath } from "@/lib/consent";

// /api/inbound authenticates the Email Worker with its own secret, /api/mcp the Claude connector with an OAuth token:
// neither has a session. /.well-known tells Claude where to sign in.
const PUBLIC_ROUTES = ["/login", "/privacy", "/api/inbound", "/api/mcp", "/.well-known/"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // getClaims() verifies the JWT locally and refreshes an expired session.
  const { data } = await supabase.auth.getClaims();
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_ROUTES.some((route) => pathname.startsWith(route));

  if (!data?.claims && !isPublic) {
    const login = new URL("/login", request.url);
    // Claude's connection resumes after signing in.
    const next = consentPath(pathname + request.nextUrl.search);
    if (next) login.searchParams.set("next", next);
    return NextResponse.redirect(login);
  }
  if (data?.claims && pathname === "/login") return NextResponse.redirect(new URL("/", request.url));
  return response;
}

export const config = {
  // Browsers fetch icons and the manifest without a session: a redirect to /login would break them.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|manifest.webmanifest|robots.txt|sw.js).*)"],
};
