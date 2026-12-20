import type { EntityManager } from "@mikro-orm/postgresql";
import { ErroreApp } from "../../lib/errori.js";

const FINESTRA_S = 15 * 60;
// Per user: slows down guessing one password. No per-IP limit (no Redis): scrypt and the few
// usernames are what is left against trying many usernames.
const MAX_TENTATIVI = 5;

// `gruppo` separates the counters: "login" (by username key) and "password" (the user changing
// their own password, by user id). Each has its own columns on `utente`.
const gruppi = {
  login: { tentativi: "tentativi_login", dal: "tentativi_login_dal", chiave: "chiave_username" },
  password: { tentativi: "tentativi_password", dal: "tentativi_password_dal", chiave: "id" },
} as const;

/**
 * Fixed-window rate limit on password checks, on columns of `utente`: one atomic UPDATE per attempt.
 * An unknown username has no row, so it is not counted (it can only get 401).
 */
export function creaLimiteLogin(em: EntityManager, gruppo: keyof typeof gruppi = "login") {
  const { tentativi, dal, chiave } = gruppi[gruppo];
  const finestraScaduta = `"${dal}" is null or "${dal}" <= now() - interval '${FINESTRA_S} seconds'`;

  return {
    /** Counts an attempt; throws 429 TROPPI_TENTATIVI past the limit. */
    async registraTentativo(valore: string): Promise<void> {
      // SET reads the old row in both CASEs; RETURNING sees the new values.
      const righe = await em.getConnection().execute<{ tentativi: number; ttl: number }[]>(
        `update "utente" set
           "${tentativi}" = case when ${finestraScaduta} then 1 else "${tentativi}" + 1 end,
           "${dal}" = case when ${finestraScaduta} then now() else "${dal}" end
         where "${chiave}" = ?
         returning "${tentativi}" as tentativi,
           ceil(extract(epoch from "${dal}" + interval '${FINESTRA_S} seconds' - now()))::int as ttl`,
        [valore],
      );
      const conteggio = righe[0];
      if (conteggio && conteggio.tentativi > MAX_TENTATIVI) {
        throw new ErroreApp(429, "TROPPI_TENTATIVI", "Troppi tentativi, riprova più tardi", {
          riprovaTraS: Math.max(conteggio.ttl, 1),
        });
      }
    },

    /** After a correct password the counter starts over. */
    async azzera(valore: string): Promise<void> {
      await em
        .getConnection()
        .execute(`update "utente" set "${tentativi}" = 0, "${dal}" = null where "${chiave}" = ?`, [
          valore,
        ]);
    },
  };
}
