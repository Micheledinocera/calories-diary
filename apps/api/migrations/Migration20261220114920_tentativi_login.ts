import { Migration } from "@mikro-orm/migrations";

export class Migration20261220114920_tentativi_login extends Migration {
  override name = "Migration20261220114920_tentativi_login";

  override up(): void | Promise<void> {
    this.addSql(
      `alter table "utente" add "tentativi_login" int not null default 0, add "tentativi_login_dal" timestamptz null, add "tentativi_password" int not null default 0, add "tentativi_password_dal" timestamptz null;`,
    );
  }

  override down(): void | Promise<void> {
    this.addSql(
      `alter table "utente" drop column "tentativi_login", drop column "tentativi_login_dal", drop column "tentativi_password", drop column "tentativi_password_dal";`,
    );
  }
}
