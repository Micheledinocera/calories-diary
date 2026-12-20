import type { MikroORM } from "@mikro-orm/postgresql";
import type { Health } from "@calories-diary/shared";
import { Router } from "express";

/** Used by Docker HEALTHCHECK and the deploy smoke test: 200 if the DB answers, 503 otherwise. */
export function healthRouter(deps: { orm: MikroORM; versione: string }): Router {
  const router = Router();

  router.get("/health", async (_req, res) => {
    // A real query: MikroORM connects lazily, checkConnection() is false before the first query.
    const db = await deps.orm.em
      .getConnection()
      .execute("select 1")
      .then(
        () => true,
        () => false,
      );
    const body: Health = {
      stato: db ? "ok" : "errore",
      db: db ? "ok" : "errore",
      versione: deps.versione,
    };
    res.status(db ? 200 : 503).json(body);
  });

  return router;
}
