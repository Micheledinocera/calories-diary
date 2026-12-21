import { randomUUID } from "node:crypto";
import { MikroORM } from "@mikro-orm/postgresql";
import { stimaFabbisognoSchema } from "@calories-diary/shared";
import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { creaApp } from "../src/app.js";
import { caricaEnv } from "../src/config/env.js";
import { creaConfigOrm } from "../src/db/mikro-orm.config.js";
import { creaLogger } from "../src/lib/logger.js";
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
  // 12 settimane, dal 2 marzo: una pesata ogni lunedì, 13 in tutto.
  const periodo = giorni("2026-03-02", 85);
  const lunedi = periodo.filter((_, i) => i % 7 === 0);
  const kcal = (valore: (i: number) => number) =>
    new Map(periodo.map((g, i) => [g, valore(i)] as const));

  /** The weights of someone with need `fabbisogno` who eats `mangiato`: exact energy balance. */
  function pesateCoerenti(fabbisogno: number, mangiato: Map<string, number>, pesate = lunedi) {
    let kg = 80;
    let ultimo = pesate[0]!;
    return pesate.map((giorno) => {
      for (const g of periodo.filter((p) => p >= ultimo && p < giorno)) {
        kg += ((mangiato.get(g) ?? 0) - fabbisogno) / 7700;
      }
      ultimo = giorno;
      return { giorno, kg };
    });
  }

  it("con il peso fermo è la media delle kcal, con l'intervallo, arrotondata a 10", () => {
    const pesi = lunedi.map((giorno) => ({ giorno, kg: 80 }));
    expect(
      calcolaStima(
        pesi,
        kcal(() => 2003),
      ),
    ).toEqual({
      kcal: 2000,
      minimo: 1950,
      massimo: 2060,
      da: "2026-03-02",
      a: "2026-05-25",
      giorniRegistrati: 84,
      pesate: 13,
    });
  });

  it("calando di 1 kg in 28 giorni aggiunge 275 kcal al giorno", () => {
    const pesi = lunedi.map((giorno, i) => ({ giorno, kg: 85 - (i * 7) / 28 }));
    // 1900 + 7700 / 28 = 2175 → 2180
    expect(
      calcolaStima(
        pesi,
        kcal(() => 1900),
      )?.kcal,
    ).toBe(2180);
  });

  it("lega ogni pesata alle kcal della settimana prima", () => {
    // Una settimana a 2.600, una a 1.600: il peso sale e scende, ma il fabbisogno è sempre 2.100.
    const mangiato = kcal((i) => (Math.floor(i / 7) % 2 ? 1600 : 2600));
    const stima = calcolaStima(pesateCoerenti(2100, mangiato), mangiato);
    expect(stima?.kcal).toBe(2100);
  });

  it("il peso di un giorno riflette le kcal fino al giorno prima", () => {
    const mangiato = kcal(() => 2000);
    const pesi = pesateCoerenti(2000, mangiato);
    // Le kcal del giorno dell'ultima pesata non sono ancora nel peso: non contano.
    mangiato.set(lunedi.at(-1)!, 9000);
    expect(calcolaStima(pesi, mangiato)?.kcal).toBe(2000);
  });

  it("una pesata anomala conta meno", () => {
    const pesi = lunedi.map((giorno) => ({ giorno, kg: 80 }));
    pesi[11]!.kg = 82.5; // dopo una cena salata
    const stima = calcolaStima(
      pesi,
      kcal(() => 2000),
    )!;
    expect(Math.abs(stima.kcal - 2000)).toBeLessThanOrEqual(30);
  });

  it("un giorno non registrato vale la media dei registrati della stessa settimana", () => {
    // Prima settimana a 2.500, poi 2.000; della prima settimana sono registrati solo 4 giorni.
    const mangiato = kcal((i) => (i < 7 ? 2500 : 2000));
    const pesi = pesateCoerenti(2100, mangiato);
    for (const g of periodo.slice(4, 7)) mangiato.set(g, 0);
    expect(calcolaStima(pesi, mangiato)).toMatchObject({ kcal: 2100, giorniRegistrati: 81 });
  });

  it("serve il 70% dei giorni registrati", () => {
    const pesi = lunedi.map((giorno) => ({ giorno, kg: 80 }));
    // 84 giorni che contano: 59 registrati è il 70%, 58 no.
    expect(
      calcolaStima(
        pesi,
        kcal((i) => (i < 59 ? 2000 : 0)),
      ),
    ).not.toBeNull();
    expect(
      calcolaStima(
        pesi,
        kcal((i) => (i < 58 ? 2000 : 0)),
      ),
    ).toBeNull();
  });

  it("con un intervallo oltre ± 100 kcal non stima", () => {
    const pesi = lunedi.map((giorno) => ({ giorno, kg: 80 }));
    // Anche con pesate perfette si assume un'oscillazione di 0,5 kg: 9 pesate settimanali non
    // bastano, 10 sì.
    expect(
      calcolaStima(
        pesi.slice(0, 9),
        kcal(() => 2000),
      ),
    ).toBeNull();
    expect(
      calcolaStima(
        pesi.slice(0, 10),
        kcal(() => 2000),
      ),
    ).not.toBeNull();
    // Pesate che oscillano di 1 kg allargano l'intervallo.
    const ballerine = pesi.map((p, i) => ({ ...p, kg: i % 2 ? 81 : 79 }));
    expect(
      calcolaStima(
        ballerine,
        kcal(() => 2000),
      ),
    ).toBeNull();
  });

  it("senza 4 pesate o 14 giorni non stima", () => {
    const mangiato = kcal(() => 2000);
    const fitte = periodo.slice(0, 14).map((giorno) => ({ giorno, kg: 80 }));
    expect(calcolaStima(fitte, mangiato)).toBeNull();
    const tre = lunedi.slice(0, 3).map((giorno) => ({ giorno, kg: 80 }));
    expect(calcolaStima(tre, mangiato)).toBeNull();
  });

  it("fuori dai limiti del fabbisogno non stima", () => {
    // Prendere 1 kg a settimana mangiando 300 kcal al giorno: dati non plausibili.
    const pesi = lunedi.map((giorno, i) => ({ giorno, kg: 80 + i }));
    expect(
      calcolaStima(
        pesi,
        kcal(() => 300),
      ),
    ).toBeNull();
  });
});

describe("GET /obiettivi/stima", () => {
  let orm: MikroORM;
  let app: Express;
  let auth: { Authorization: string };

  beforeAll(async () => {
    const env = caricaEnv();
    orm = await MikroORM.init(creaConfigOrm(env));

    app = creaApp({
      env,
      orm,
      logger: creaLogger(env),
      provider: creaProviderFinto().provider,
    });
    const login = await request(app).post("/auth/login").send(utenteStimaTest).expect(200);
    auth = { Authorization: `Bearer ${login.body.token}` };
  });

  afterAll(async () => {
    await orm.close(true);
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

  it("stima dalle pesate degli ultimi 4 mesi e dai giorni registrati tra di esse", async () => {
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
    // 500 g di pasta al giorno: 2000 kcal, per 35 giorni più quello dell'ultima pesata.
    const periodo = giorni("2026-03-01", 36);
    for (const giorno of periodo) {
      await request(app)
        .post(`/diario/${giorno}/pasti`)
        .set(auth)
        .send({ tipo: "pranzo", voci: [{ alimento, quantita: 500 }] })
        .expect(200);
    }

    // Una pesata oltre i 4 mesi dall'ultima resta fuori dalla finestra.
    await pesa("2025-11-01", 120);
    // Una pesata al giorno: dopo 3 settimane l'intervallo è ancora troppo largo.
    for (const giorno of periodo.slice(0, 22)) await pesa(giorno, 80);
    expect(await stima()).toBeNull();

    for (const giorno of periodo.slice(22)) await pesa(giorno, 80);
    expect(await stima()).toEqual({
      kcal: 2000,
      minimo: 1920,
      massimo: 2080,
      da: "2026-03-01",
      a: "2026-04-05",
      // Le kcal del giorno dell'ultima pesata non contano ancora.
      giorniRegistrati: 35,
      pesate: 36,
    });
  });
});
