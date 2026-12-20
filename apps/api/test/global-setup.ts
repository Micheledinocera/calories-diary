import { MikroORM } from "@mikro-orm/postgresql";
import { caricaEnv } from "../src/config/env.js";
import { creaConfigOrm } from "../src/db/mikro-orm.config.js";
import { DatabaseSeeder } from "../src/db/seeders/database.seeder.js";
import { creaUtentiService } from "../src/modules/utenti/utenti.service.js";
import { adminTest, altroUtenteTest, utenteStimaTest, utenteTest } from "./utenti-test.js";

/** Rebuilds the test database from the migrations, creates the test users, then seeds it. */
export default async function setup() {
  const env = caricaEnv();
  const orm = await MikroORM.init(creaConfigOrm(env));
  try {
    await orm.schema.drop({ dropMigrationsTable: true });
    await orm.migrator.up();
    const utenti = creaUtentiService(orm.em.fork());
    for (const { username, password } of [utenteTest, altroUtenteTest, utenteStimaTest]) {
      await utenti.crea(username, password);
    }
    await utenti.crea(adminTest.username, adminTest.password, "admin");
    await orm.seeder.seed(DatabaseSeeder);
  } finally {
    await orm.close(true);
  }
}
