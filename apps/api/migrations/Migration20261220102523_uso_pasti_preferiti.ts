import { Migration } from "@mikro-orm/migrations";

export class Migration20261220102523_uso_pasti_preferiti extends Migration {
  override name = "Migration20261220102523_uso_pasti_preferiti";

  override up(): void | Promise<void> {
    this.addSql(
      `create table "uso_pasto_preferito" ("id" uuid not null, "utente_id" uuid not null, "pasto_preferito_id" uuid not null, "ultimo_uso" timestamptz null, "utilizzi" int not null default 0, primary key ("id"));`,
    );
    this.addSql(
      `create index "uso_pasto_preferito_pasto_preferito_id_index" on "uso_pasto_preferito" ("pasto_preferito_id");`,
    );
    this.addSql(
      `alter table "uso_pasto_preferito" add constraint "uso_pasto_preferito_utente_id_pasto_preferito_id_unique" unique ("utente_id", "pasto_preferito_id");`,
    );

    this.addSql(
      `alter table "uso_pasto_preferito" add constraint "uso_pasto_preferito_utente_id_foreign" foreign key ("utente_id") references "utente" ("id") on delete cascade;`,
    );
    this.addSql(
      `alter table "uso_pasto_preferito" add constraint "uso_pasto_preferito_pasto_preferito_id_foreign" foreign key ("pasto_preferito_id") references "pasto_preferito" ("id") on delete cascade;`,
    );

    // Starting counts: the diary meals of the last 30 days still linked to the favorite meal
    // (a meal changed after it was added has lost the link, so the count is partial).
    this.addSql(
      `insert into "uso_pasto_preferito" ("id", "utente_id", "pasto_preferito_id", "ultimo_uso", "utilizzi") select gen_random_uuid(), "p"."utente_id", "p"."preferito_id", max("p"."creato_il"), count(*) from "pasto" as "p" where "p"."preferito_id" is not null and "p"."giorno" >= current_date - 30 group by "p"."utente_id", "p"."preferito_id";`,
    );
  }

  override down(): void | Promise<void> {
    this.addSql(`drop table if exists "uso_pasto_preferito" cascade;`);
  }
}
