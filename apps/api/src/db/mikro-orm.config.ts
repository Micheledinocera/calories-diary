import { join } from "node:path";
import { Migrator } from "@mikro-orm/migrations";
import { defineConfig } from "@mikro-orm/postgresql";
import { SeedManager } from "@mikro-orm/seeder";
import type { Env } from "../config/env.js";
import { CA_SUPABASE } from "./ca-supabase.js";
import { entita } from "./entita.js";

// Same relative path from src/db (tsx) and dist/src/db (compiled): apps/api/migrations or dist/migrations.
const cartellaMigrazioni = join(import.meta.dirname, "../../migrations");

// MikroORM takes only host, port, user, password and database from clientUrl: sslmode becomes the pg `ssl` option.
// require (Neon) and verify-*: TLS with the certificate always checked, against the system CAs or,
// for Supabase hosts (pooler and direct connection), against Supabase's own CA.
// No sslmode: plain connection (local Docker). Any other value is refused, so that a leftover
// sslmode=no-verify cannot silently turn into a connection without TLS.
const sslmodeVerificati = new Set(["require", "verify-ca", "verify-full"]);
const hostSupabase = /\.supabase\.(com|co)$/;
const sslDaSslmode = (sslmode: string | null, host: string) => {
  if (!sslmode) return {};
  if (!sslmodeVerificati.has(sslmode)) {
    throw new Error(`sslmode non supportato: ${sslmode} (usa require, verify-ca o verify-full)`);
  }
  return hostSupabase.test(host)
    ? { ssl: { ca: CA_SUPABASE, rejectUnauthorized: true } }
    : { ssl: true };
};

/**
 * @param diretta use DATABASE_URL_DIRECT (Supabase Session pooler), for migrations only.
 */
export function creaConfigOrm(env: Env, { diretta = false } = {}) {
  const clientUrl = diretta ? (env.DATABASE_URL_DIRECT ?? env.DATABASE_URL) : env.DATABASE_URL;
  const url = new URL(clientUrl);
  return defineConfig({
    clientUrl,
    driverOptions: sslDaSslmode(url.searchParams.get("sslmode"), url.hostname),
    entities: entita,
    extensions: [Migrator, SeedManager],
    migrations: {
      path: cartellaMigrazioni,
      glob: "!(*.d).{js,ts}",
      snapshotOnMigrate: false,
    },
    debug: env.LOG_LEVEL === "trace",
  });
}
