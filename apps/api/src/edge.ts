// Entry of the Supabase Edge Function `api` (Deno): bundled by scripts/bundle-edge.ts into
// supabase/functions/api/dist. Same app as server.ts; in development and tests the API runs in Node.
import process from "node:process";
import { MikroORM } from "@mikro-orm/postgresql";
import express from "express";
import { creaApp } from "./app.js";
import { caricaEnv } from "./config/env.js";
import { creaConfigOrm } from "./db/mikro-orm.config.js";
import { creaLogger } from "./lib/logger.js";
import { creaOpenFoodFacts } from "./modules/catalogo/open-food-facts.js";

const avvio = performance.now();
const env = caricaEnv(process.env);

// The Supabase runtime refuses writes to the environment ("NotSupported"), and MikroORM writes
// MIKRO_ORM_COLORS during init: it gets a writable copy instead.
Object.defineProperty(globalThis.process, "env", {
  value: { ...process.env },
  writable: true,
  configurable: true,
});
const logger = creaLogger(env, { write: (riga: string) => console.log(riga.trimEnd()) });
const orm = await MikroORM.init(creaConfigOrm(env));
const provider = creaOpenFoodFacts({
  baseUrl: env.OFF_BASE_URL,
  userAgent: `CaloriesDiary/${env.APP_VERSION} (${env.OFF_CONTATTO})`,
  logger,
});

// Supabase routes every path of the function under its name: /api/health, /api/diario/...
const radice = express();
radice.disable("x-powered-by");
radice.use("/api", creaApp({ env, orm, logger, provider }));
radice.listen(env.PORT, () => {
  logger.info(
    { versione: env.APP_VERSION, avvioMs: Math.round(performance.now() - avvio) },
    "API pronta",
  );
});
