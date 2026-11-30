import { randomUUID } from "node:crypto";
import { defineEntity, p } from "@mikro-orm/core";
import { Utente } from "../utenti/utente.entity.js";

/** The user's body weight on a day, in kg: at most one per day (unique index). */
export const PesoSchema = defineEntity({
  name: "Peso",
  properties: {
    id: p
      .uuid()
      .primary()
      .onCreate(() => randomUUID()),
    utente: () => p.manyToOne(Utente).deleteRule("cascade"),
    giorno: p.date(),
    kg: p.decimal("number").precision(5).scale(1),
    creatoIl: p.datetime().onCreate(() => new Date()),
    aggiornatoIl: p
      .datetime()
      .onCreate(() => new Date())
      .onUpdate(() => new Date()),
  },
  uniques: [{ properties: ["utente", "giorno"] }],
});

export class Peso extends PesoSchema.class {}
PesoSchema.setClass(Peso);
