import { Migration } from "@mikro-orm/migrations";

export class Migration20261130162334_peso extends Migration {
  override name = "Migration20261130162334_peso";

  override up(): void | Promise<void> {
    this.addSql(
      `create table "peso" ("id" uuid not null, "utente_id" uuid not null, "giorno" date not null, "kg" numeric(5,1) not null, "creato_il" timestamptz not null, "aggiornato_il" timestamptz not null, primary key ("id"));`,
    );
    this.addSql(
      `alter table "peso" add constraint "peso_utente_id_giorno_unique" unique ("utente_id", "giorno");`,
    );

    this.addSql(
      `alter table "peso" add constraint "peso_utente_id_foreign" foreign key ("utente_id") references "utente" ("id") on delete cascade;`,
    );
  }

  override down(): void | Promise<void> {
    this.addSql(`drop table if exists "peso" cascade;`);
  }
}
