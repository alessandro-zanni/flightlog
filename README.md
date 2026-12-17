# flightlog

App personale per lo storico dei voli, ispirata a Flighty (senza tracking live). Stato: online su flightlog.alessandrozanni.dev, import automatico delle mail di volo (2026-10-29).

Analisi di fattibilità: [docs/analysis.md](docs/analysis.md).

## Local development

Supabase locale su porte 5642x (le 543xx e 553xx sono di altri progetti):

```sh
supabase start                       # migrations + seed sintetico
bun run db:import                    # voli reali da data/flights.json (opzionale)
bun run dev
```

`.env.local` (non committato) con `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:56421`,
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY` presi da `supabase status`.
Registrazione chiusa: l'unico utente si crea dall'API admin (`POST /auth/v1/admin/users` con la
secret key, `email_confirm: true`). La policy RLS su `flights` riconosce come proprietario il primo
utente creato (`private.is_owner()`): ogni account successivo non vede né scrive nulla, anche se
per errore si riaprono le registrazioni. Dopo una migration: `bun run db:types`.

CSP in `next.config.ts`, senza nonce (renderebbero dinamica ogni pagina): una nuova origine esterna
(mappe, API dal browser) va aggiunta lì. La Vercel Toolbar è spenta nelle impostazioni del team (preview
e produzione): accesa, la CSP blocca `vercel.live` e su staging compare un errore in console.

## Deploy

Account dedicati (`azanni-flightlog` su Vercel, org "Flightlog" su Supabase), token in `.envrc`
(direnv, non committato).

| Ramo      | Supabase (eu-central-1)                      | Vercel (fra1)                           |
| --------- | -------------------------------------------- | --------------------------------------- |
| `main`    | `flightlog` (`ttqhycpthnrvzjhcxysq`)         | `flightlog` → flightlog.alessandrozanni.dev |
| `develop` | `flightlog-staging` (`aakiprqmkshlcatajady`) | preview di `flightlog` → staging-flightlog.alessandrozanni.dev (dominio del progetto legato al branch `develop`), dietro login Vercel |

- Push su `main`/`develop` → `.github/workflows/deploy.yml` (lint, typecheck, test, deploy). Unico
  secret GitHub: `VERCEL_TOKEN`. Un solo progetto Vercel: env di staging sul target Preview,
  protezione Standard (preview dietro login, produzione pubblica).
- Migration: `bunx supabase link --project-ref <ref>` + `bunx supabase db push --remote`, prima su staging, poi
  su prod, **prima** del push del codice che le usa. Poi advisor su entrambi.
- DNS su Cloudflare (CNAME "DNS only" + TXT `_vercel`: il dominio appartiene all'account Vercel
  personale). Prod senza protezione Vercel: l'app ha il suo login.
- Login: utenti creati dall'API admin, password nel Portachiavi (`flightlog-login-prod`,
  `flightlog-login-staging`).
- Password dei database nel Portachiavi (`supabase-db-flightlog`, `supabase-db-flightlog-staging`).

## Import da mail

Inoltra (a mano o con un filtro Gmail) le conferme di volo a `flights@alessandrozanni.dev`.

1. Cloudflare Email Routing: regola `flights@` → Email Worker `flightlog-inbound` (`worker/`). Gli
   altri indirizzi restano sul catch-all verso Gmail. Inoltri automatici: vincoli nel `CLAUDE.md` di
   `~/projects/personal/gmail-filters` (sezione "Inoltro a flightlog").
2. Il Worker scarta le mail senza SPF valido per il mittente, poi accetta solo quelli in `ALLOWED_FROM` (senza il `+tag` dell'inoltro automatico
   Gmail), legge la mail con `postal-mime` e la manda a `POST /api/inbound` con `INBOUND_SECRET`.
   La mail di conferma inoltro di Gmail (anche lei con SPF valido) passa a `FORWARD_TO`.
3. `/api/inbound` chiede a Claude Haiku 5.5 PNR e tratte in cui Alessandro è passeggero, con stato
   (confermata/cancellata), tratta originale sostituita e se la mail elenca tutta la prenotazione
   (`complete`). `planChanges` le confronta con le righe dello stesso PNR (o senza PNR, inserite a mano):
   - nuova tratta → insert; tratta già presente → aggiorna volo/PNR se cambiano (una mail senza volo o
     PNR non cancella quelli salvati);
   - stesso volo cancellato e riprenotato con un altro PNR → la riga cancellata passa al nuovo PNR, torna
     `booked` (il vincolo unico non ha il PNR, un insert verrebbe scartato);
   - cancellata → resta, con stato `cancelled`; modificata con `replaces` → update della riga originale;
   - itinerario completo → è lo stato della prenotazione: le tratte di quel PNR che non elenca più vanno,
     ma se una tratta della mail viene scartata (tratta o compagnia non valide) non si rimuove niente.
   Un volo spostato (data, tratta o numero, a mano o da mail) perde i gate e rifà la ricerca del gate.
   Una mail senza tratte non tocca niente. Costo: circa 0,001 $ a mail.
   Gli avvisi di ritardo (Ryanair, oggetto "Volo ritardato" o "has been delayed") non passano dal modello:
   `delayNotice` legge PNR e volo dall'oggetto e il nuovo orario dal corpo, e lo salva in
   `departure_estimated_time` sul volo di quel giorno. `departure_time` resta l'orario previsto. Senza nuovo
   orario, o per un volo che non c'è, la mail è accettata e ignorata; se l'oggetto non si legge, bounce.
4. Nessun volo trovato o errore → il Worker rifiuta la mail: arriva un bounce al mittente, nessuna
   mail si perde in silenzio.

- Deploy del Worker: `bun run worker:deploy` (token Cloudflare in `~/.zshrc`). Secret:
  `wrangler secret put INBOUND_SECRET -c worker/wrangler.toml`, valore nel Portachiavi
  (`flightlog-inbound-secret`), lo stesso che c'è su Vercel prod.
- Su Vercel prod, oltre alle variabili Supabase: `INBOUND_SECRET`, `SUPABASE_SECRET_KEY`,
  `ANTHROPIC_API_KEY`. Staging non riceve mail.

## Connettore Claude

Server MCP remoto su `/api/mcp`, in sola lettura, con un solo tool: `prossimi_voli` (lo usa il widget iPhone).
Login con l'OAuth server di Supabase, consenso su `/oauth/consent`. I tool usano il token dell'utente; le policy
`flights_oauth_no_*` impediscono di scrivere ai token con claim `client_id`.

- Supabase, solo prod (su staging è spento: Claude non lo raggiunge): Authentication → OAuth Server acceso, "Allow Dynamic OAuth Apps" acceso, path
  `/oauth/consent`, Site URL uguale al dominio dell'app. In locale è già in `supabase/config.toml`; il consenso
  torna su `site_url` (porta 3000).
- Claude: Impostazioni → Connettori → connettore personalizzato, `https://flightlog.alessandrozanni.dev/api/mcp`.
  Dopo aver aggiunto o cambiato un tool: "Aggiorna elenco strumenti".
- Lo staging è dietro il login Vercel, Claude non lo raggiunge: il giro con Claude si prova solo in produzione.
- I gate sono quelli salvati: il tool non chiama AeroDataBox, li aggiorna solo l'apertura dell'app.

## Dipendenze bloccate

- `maplibre-gl` resta su `~6.18`: la 6.19 ha tolto il `transform` interno che `@deck.gl/mapbox` 9.4
  legge ancora (lo shim in `components/globe-scene.tsx` non basta più). Si sblocca quando deck.gl
  supporta il nuovo modello della camera di MapLibre.

## Static analysis

SonarQube in locale, istanza condivisa in `~/projects/sonarqube` (Docker, non in CI), project key
`flightlog`: `bun run sonar` (test con copertura + scan). Copertura misurata su `lib/` e `worker/`.
Scan prima di un rilascio e dopo cambi grossi.
