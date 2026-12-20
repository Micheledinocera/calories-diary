import { randomUUID } from "node:crypto";
import { defineEntity, p } from "@mikro-orm/core";
import { Utente } from "../utenti/utente.entity.js";
import { PastoPreferito } from "./pasto-preferito.entity.js";

/**
 * How often one user adds a favorite meal to their diary: the "Più usati" order of the favorite
 * meals, per user like UsoAlimento. A missing row means never used.
 */
export const UsoPastoPreferitoSchema = defineEntity({
  name: "UsoPastoPreferito",
  properties: {
    id: p
      .uuid()
      .primary()
      .onCreate(() => randomUUID()),
    utente: () => p.manyToOne(Utente).deleteRule("cascade"),
    pastoPreferito: () => p.manyToOne(PastoPreferito).deleteRule("cascade"),
    // Updated by the diary when the favorite meal is added to a day.
    ultimoUso: p.datetime().nullable(),
    utilizzi: p.integer().default(0),
  },
  uniques: [{ properties: ["utente", "pastoPreferito"] }],
  indexes: [{ properties: ["pastoPreferito"] }],
});

export class UsoPastoPreferito extends UsoPastoPreferitoSchema.class {}
UsoPastoPreferitoSchema.setClass(UsoPastoPreferito);
