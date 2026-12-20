import type { PastoPreferito, VoceSuggerita } from "@calories-diary/shared";
import { describe, expect, it } from "vitest";
import { kcalGiornataCon, migliori, totaliUsabili } from "../app/utils/confronto";

const voce = (kcal: number, archiviato = false): VoceSuggerita => ({
  alimento: { id: crypto.randomUUID(), nome: "A", marca: null, unitaBase: "g", archiviato },
  quantita: 100,
  valori: { kcal, proteine: kcal / 10, carboidrati: kcal / 20, grassi: kcal / 40 },
});

const piatto = (voci: VoceSuggerita[]): PastoPreferito => ({
  id: crypto.randomUUID(),
  nome: "Piatto",
  autore: "io",
  mio: true,
  voci,
  tags: [],
  totali: { kcal: 0, proteine: 0, carboidrati: 0, grassi: 0 },
  aggiornatoIl: "2026-12-20T10:00:00.000Z",
});

describe("totaliUsabili", () => {
  it("somma le voci senza gli alimenti archiviati e dice quante ne salta", () => {
    const { totali, saltate } = totaliUsabili(piatto([voce(200), voce(100, true), voce(50)]));
    expect(totali).toEqual({ kcal: 250, proteine: 25, carboidrati: 12.5, grassi: 6.25 });
    expect(saltate).toBe(1);
  });
});

describe("migliori", () => {
  it("evidenzia il minimo o il massimo, anche a pari merito", () => {
    expect(migliori([640, 480, 820], "min")).toEqual(new Set([1]));
    expect(migliori([38, 32, 38], "max")).toEqual(new Set([0, 2]));
  });

  it("non evidenzia nulla con una colonna, valori uguali una volta arrotondati o senza criterio", () => {
    expect(migliori([640], "min")).toEqual(new Set());
    expect(migliori([30.2, 29.8], "max")).toEqual(new Set());
    expect(migliori([10, 20], null)).toEqual(new Set());
  });
});

describe("kcalGiornataCon", () => {
  it("toglie il pasto attuale e aggiunge il piatto", () => {
    expect(kcalGiornataCon(2250, 820, 480)).toBe(1910);
  });
});
