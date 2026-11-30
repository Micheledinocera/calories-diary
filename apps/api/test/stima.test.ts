import { randomUUID } from "node:crypto";
import { MikroORM } from "@mikro-orm/postgresql";
import { stimaFabbisognoSchema } from "@calories-diary/shared";
import type { Express } from "express";
import type { Redis } from "ioredis";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { creaApp } from "../src/app.js";
import { caricaEnv } from "../src/config/env.js";
import { creaConfigOrm } from "../src/db/mikro-orm.config.js";
import { creaLogger } from "../src/lib/logger.js";
import { creaRedis } from "../src/lib/redis.js";
import { calcolaStima, mesiPrima } from "../src/modules/obiettivi/stima.js";
import { creaProviderFinto } from "./provider-finto.js";
import { utenteStimaTest } from "./utenti-test.js";

/** `n` consecutive days from `da`, as `YYYY-MM-DD`. */
function giorni(da: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(`${da}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
}

describe("mesiPrima", () => {
  it("torna indietro di mesi, fermandosi alla fine di un mese più corto", () => {
    expect(mesiPrima("2026-11-30", 3)).toBe("2026-08-30");
    expect(mesiPrima("2026-05-31", 3)).toBe("2026-02-28");
    expect(mesiPrima("2026-02-15", 3)).toBe("2025-11-15");
  });
});

describe("calcolaStima", () => {
  const mese = giorni("2026-03-01", 29);
  const kcal = (valore: number, lista = mese) => new Map(lista.map((g) => [g, valore]));

  it("con il peso fermo è la media delle kcal, arrotondata a 50", () => {
    const pesi = ["2026-03-01", "2026-03-15", "2026-03-29"].map((giorno) => ({ giorno, kg: 80 }));
    expect(calcolaStima(pesi, kcal(2010))).toEqual({
      kcal: 2000,
      da: "2026-03-01",
      a: "2026-03-29",
      giorniRegistrati: 29,
      pesate: 3,
    });
  });

  it("calando di 1 kg in 28 giorni aggiunge 275 kcal al giorno", () => {
    const pesi = [
      { giorno: "2026-03-01", kg: 81 },
      { giorno: "2026-03-15", kg: 80.5 },
      { giorno: "2026-03-29", kg: 80 },
    ];
    // 1900 + 7700 / 28 = 2175 → 2200
    expect(calcolaStima(pesi, kcal(1900))?.kcal).toBe(2200);
  });

  it("segue la tendenza di tutte le pesate, non solo la prima e l'ultima", () => {
    const pesi = [
      { giorno: "2026-03-01", kg: 80 },
      { giorno: "2026-03-08", kg: 82 }, // acqua
      { giorno: "2026-03-15", kg: 80 },
      { giorno: "2026-03-22", kg: 80 },
      { giorno: "2026-03-29", kg: 80 },
    ];
    // Prima e ultima pesata uguali, ma la retta scende: la stima supera la media.
    expect(calcolaStima(pesi, kcal(2000))!.kcal).toBeGreaterThan(2000);
  });

  it("conta solo i giorni registrati tra la prima e l'ultima pesata", () => {
    const pesi = ["2026-03-01", "2026-03-15", "2026-03-29"].map((giorno) => ({ giorno, kg: 80 }));
    const registrati = kcal(2000, mese.slice(0, 20));
    for (const g of mese.slice(20)) registrati.set(g, 0);
    registrati.set("2026-02-28", 5000);
    registrati.set("2026-03-30", 5000);
    expect(calcolaStima(pesi, registrati)).toMatchObject({ kcal: 2000, giorniRegistrati: 20 });
  });

  it("senza 3 pesate o 14 giorni registrati non stima", () => {
    const tre = ["2026-03-01", "2026-03-15", "2026-03-29"].map((giorno) => ({ giorno, kg: 80 }));
    expect(calcolaStima(tre.slice(0, 2), kcal(2000))).toBeNull();
    expect(calcolaStima(tre, kcal(2000, mese.slice(0, 13)))).toBeNull();
    expect(calcolaStima(tre, kcal(2000, mese.slice(0, 14)))).not.toBeNull();
  });

  it("fuori dai limiti del fabbisogno non stima", () => {
    const pesi = [
      { giorno: "2026-03-01", kg: 80 },
      { giorno: "2026-03-15", kg: 85 },
      { giorno: "2026-03-29", kg: 90 },
    ];
    // Prendere 10 kg in un mese mangiando 300 kcal al giorno: dati non plausibili.
    expect(calcolaStima(pesi, kcal(300))).toBeNull();
  });
});

describe("GET /obiettivi/stima", () => {
  let orm: MikroORM;
  let redis: Redis;
  let app: Express;
  let auth: { Authorization: string };

  beforeAll(async () => {
    const env = caricaEnv();
    orm = await MikroORM.init(creaConfigOrm(env));
    redis = creaRedis(env);
    await redis.connect();
    app = creaApp({
      env,
      orm,
      redis,
      logger: creaLogger(env),
      provider: creaProviderFinto().provider,
    });
    const login = await request(app).post("/auth/login").send(utenteStimaTest).expect(200);
    auth = { Authorization: `Bearer ${login.body.token}` };
  });

  afterAll(async () => {
    await orm.close(true);
    await redis.quit();
  });

  const stima = async () =>
    stimaFabbisognoSchema.parse(
      (await request(app).get("/obiettivi/stima").set(auth).expect(200)).body,
    );
  const pesa = (giorno: string, kg: number) =>
    request(app).put(`/diario/${giorno}/peso`).set(auth).send({ kg }).expect(200);

  it("richiede l'autenticazione", async () => {
    await request(app).get("/obiettivi/stima").expect(401);
  });

  it("stima dalle pesate degli ultimi 3 mesi e dai giorni registrati tra di esse", async () => {
    expect(await stima()).toBeNull();

    const alimento = (
      await request(app)
        .post("/alimenti")
        .set(auth)
        .send({
          nome: `Pasta della stima ${randomUUID()}`,
          valoriPer100: { kcal: 400, proteine: 12, carboidrati: 75, grassi: 2 },
        })
        .expect(201)
    ).body.id as string;
    // 500 g di pasta al giorno: 2000 kcal.
    for (const giorno of giorni("2026-03-01", 15)) {
      await request(app)
        .post(`/diario/${giorno}/pasti`)
        .set(auth)
        .send({ tipo: "pranzo", voci: [{ alimento, quantita: 500 }] })
        .expect(200);
    }

    // Una pesata oltre i 3 mesi dall'ultima resta fuori dalla finestra.
    await pesa("2025-11-01", 120);
    await pesa("2026-03-01", 80);
    await pesa("2026-03-08", 80);
    expect(await stima()).toBeNull();

    await pesa("2026-03-15", 80);
    expect(await stima()).toEqual({
      kcal: 2000,
      da: "2026-03-01",
      a: "2026-03-15",
      giorniRegistrati: 15,
      pesate: 3,
    });
  });
});
