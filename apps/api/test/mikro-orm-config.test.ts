import { describe, expect, it } from "vitest";
import { caricaEnv } from "../src/config/env.js";
import { CA_SUPABASE } from "../src/db/ca-supabase.js";
import { creaConfigOrm } from "../src/db/mikro-orm.config.js";

const env = caricaEnv();
const neon = "postgresql://utente:segreta@ep-x.eu-central-1.aws.neon.tech/neondb";

describe("config MikroORM", () => {
  it("attiva TLS quando la connessione chiede sslmode=require", () => {
    const config = creaConfigOrm({
      ...env,
      DATABASE_URL: `${neon}?sslmode=require&channel_binding=require`,
    });
    expect(config.driverOptions).toEqual({ ssl: true });
  });

  it("usa la connessione diretta per le migrazioni", () => {
    const config = creaConfigOrm(
      { ...env, DATABASE_URL: neon, DATABASE_URL_DIRECT: `${neon}?sslmode=verify-full` },
      { diretta: true },
    );
    expect(config.clientUrl).toBe(`${neon}?sslmode=verify-full`);
    expect(config.driverOptions).toEqual({ ssl: true });
  });

  it("verifica il certificato del pooler di Supabase con la CA di Supabase", () => {
    const config = creaConfigOrm({
      ...env,
      DATABASE_URL:
        "postgresql://postgres.ref:segreta@aws-0-eu-central-1.pooler.supabase.com:6543/postgres?sslmode=verify-full",
    });
    expect(config.driverOptions).toEqual({ ssl: { ca: CA_SUPABASE, rejectUnauthorized: true } });
  });

  it("usa la CA di Supabase anche per la connessione diretta", () => {
    const config = creaConfigOrm({
      ...env,
      DATABASE_URL:
        "postgresql://postgres:segreta@db.ref.supabase.co:5432/postgres?sslmode=require",
    });
    expect(config.driverOptions).toEqual({ ssl: { ca: CA_SUPABASE, rejectUnauthorized: true } });
  });

  it("rifiuta sslmode=no-verify invece di connettersi senza TLS", () => {
    expect(() => creaConfigOrm({ ...env, DATABASE_URL: `${neon}?sslmode=no-verify` })).toThrow(
      /sslmode non supportato: no-verify/,
    );
  });

  it("lascia la connessione in chiaro senza sslmode (Docker locale)", () => {
    const config = creaConfigOrm({
      ...env,
      DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/db",
    });
    expect(config.driverOptions).toEqual({});
  });
});
