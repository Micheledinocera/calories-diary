import type { PastoPreferito, Valori } from "@calories-diary/shared";

/** How many favorite meals the comparison takes: with the current meal of a day, or alone. */
export const MAX_PIATTI_CON_PASTO = 2;
export const MAX_PIATTI = 3;

/** The values compared, in the order of the rows; `meglio` is the value to highlight. */
export const righeConfronto = [
  { chiave: "kcal", etichetta: "kcal", unita: "", meglio: "min" },
  { chiave: "carboidrati", etichetta: "Carboidrati", unita: " g", meglio: null },
  { chiave: "proteine", etichetta: "Proteine", unita: " g", meglio: "max" },
  { chiave: "grassi", etichetta: "Grassi", unita: " g", meglio: null },
] as const satisfies readonly {
  chiave: keyof Valori;
  etichetta: string;
  unita: string;
  meglio: "min" | "max" | null;
}[];

/**
 * What the favorite meal would really add to the user's day: its entries without the foods the
 * user archived, which the diary skips. `saltate` counts those left out.
 */
export function totaliUsabili(piatto: PastoPreferito): { totali: Valori; saltate: number } {
  const usabili = piatto.voci.filter((v) => !v.alimento.archiviato);
  const totali = usabili.reduce(
    (t, { valori: v }) => ({
      kcal: t.kcal + v.kcal,
      proteine: t.proteine + v.proteine,
      carboidrati: t.carboidrati + v.carboidrati,
      grassi: t.grassi + v.grassi,
    }),
    { kcal: 0, proteine: 0, carboidrati: 0, grassi: 0 },
  );
  return { totali, saltate: piatto.voci.length - usabili.length };
}

/**
 * Indexes of the columns to highlight for one value: the lowest (`min`) or highest (`max`), compared
 * on the rounded values shown. Nothing with fewer than two columns or when they all show the same.
 */
export function migliori(valori: number[], meglio: "min" | "max" | null): Set<number> {
  const arrotondati = valori.map((v) => Math.round(v));
  if (!meglio || arrotondati.length < 2 || new Set(arrotondati).size === 1) return new Set();
  const obiettivo = meglio === "min" ? Math.min(...arrotondati) : Math.max(...arrotondati);
  return new Set(arrotondati.flatMap((v, i) => (v === obiettivo ? [i] : [])));
}

/** kcal of the day if the meal were replaced by the favorite meal. */
export const kcalGiornataCon = (kcalGiorno: number, kcalPasto: number, kcalPiatto: number) =>
  kcalGiorno - kcalPasto + kcalPiatto;
