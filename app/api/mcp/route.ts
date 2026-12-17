import type { AuthInfo } from "@modelcontextprotocol/server";
import { createClient } from "@supabase/supabase-js";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import type { Database } from "@/lib/database.types";
import { FLIGHT_COLUMNS } from "@/lib/flights";
import { today } from "@/lib/i18n";
import { upcomingFlights } from "@/lib/upcoming";

// Claude connector (remote MCP server), read by the iPhone widget. Claude signs in through Supabase's OAuth server
// (consent on /oauth/consent) and every query runs with that token: RLS applies, and a token issued to an OAuth
// client can only read (supabase/migrations/*_oauth_read_only.sql).
const db = (token?: string) =>
  createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    ...(token && { global: { headers: { Authorization: `Bearer ${token}` } } }),
    auth: { persistSession: false, autoRefreshToken: false },
  });

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "prossimi_voli",
      {
        title: "Prossimi voli",
        description:
          "I voli di Flightlog da oggi in poi, dal più vicino. Date e orari sono locali a ciascun aeroporto (timeZone). " +
          "departure.time è l'orario previsto; departure.estimatedTime c'è solo se la compagnia ha avvisato di un ritardo, " +
          "e parte nel giorno estimatedDate. Check-in e gate chiudono in base all'orario previsto. status: booked, " +
          "checked_in, missed, denied, cancelled; checked_in può essere dedotto da una mail e non è una conferma certa. " +
          "Terminal e gate sono gli ultimi noti, null se non ancora disponibili.",
        // Without it the widget cannot load on its own.
        annotations: { readOnlyHint: true },
      },
      async ({ http }) => {
        const now = today();
        // From two days back: a flight delayed past midnight is still to leave.
        const since = new Date(Date.parse(now) - 2 * 86_400_000).toISOString().slice(0, 10);
        const { data, error } = await db(http?.authInfo?.token).from("flights").select(FLIGHT_COLUMNS).gte("date", since);
        if (error) return { content: [{ type: "text", text: `Lettura non riuscita: ${error.message}` }], isError: true };
        return { content: [{ type: "text", text: JSON.stringify({ today: now, flights: upcomingFlights(data, now) }) }] };
      },
    );
  },
  { serverInfo: { name: "flightlog", version: "1.0.0" } },
);

async function verifyToken(_request: Request, token?: string): Promise<AuthInfo | undefined> {
  if (!token) return undefined;
  const { data, error } = await db().auth.getClaims(token);
  // Only tokens issued to an OAuth client: the app's own session token can write, and has no business here.
  if (error || typeof data?.claims.client_id !== "string") return undefined;
  return { token, clientId: data.claims.client_id, scopes: [], expiresAt: data.claims.exp };
}

const authHandler = withMcpAuth(handler, verifyToken, {
  required: true,
  resourceMetadataPath: "/.well-known/oauth-protected-resource/api/mcp",
});

export { authHandler as GET, authHandler as POST, authHandler as DELETE };
