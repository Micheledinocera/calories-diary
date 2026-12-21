import type { EntityManager } from "@mikro-orm/postgresql";
import type { StimaFabbisogno } from "@calories-diary/shared";
import { Peso } from "../diario/peso.entity.js";
import { valoriVoce } from "../diario/valori.js";
import { Voce } from "../diario/voce.entity.js";

/** kcal of a kg of body weight: the gap between eaten kcal and need, turned into weight. */
export const KCAL_PER_KG = 7700;
/** The window goes back from the last weight at most this many months. */
export const MESI_FINESTRA = 4;
/** Below these thresholds there is no estimate. */
export const MIN_PESATE = 4;
/** Days from the first to the last weight. */
export const MIN_GIORNI = 14;
/** Share of the days between the first weight and the day before the last one with entries. */
export const MIN_COPERTURA = 0.7;
/** The estimate is shown only when the interval is at most ± this many kcal. */
export const MAX_SEMIAMPIEZZA = 100;
/** A weight counts half every this many days back from the last one. */
export const DIMEZZAMENTO_GIORNI = 60;
/** Day-to-day noise of a weight assumed at least this, in kg, even when the data look steadier. */
export const OSCILLAZIONE_MINIMA_KG = 0.5;
/** z of a two-sided 80% interval: the true need falls inside about 4 times out of 5. */
const Z_80 = 1.2816;
/** Huber threshold, in units of the noise: a weight farther from the fit counts less. */
const SOGLIA_ANOMALIA = 1.5;
const ITERAZIONI_ROBUSTE = 10;
/** The estimate is shown rounded to 10 kcal. */
const ARROTONDAMENTO = 10;
/** Same limits as the need set by hand (`obiettiviSchema`): outside, the data are not plausible. */
const KCAL_MIN = 500;
const KCAL_MAX = 10_000;

const GIORNO_MS = 86_400_000;
const ms = (giorno: string) => Date.parse(`${giorno}T00:00:00Z`);
const traGiorni = (da: string, a: string) => Math.round((ms(a) - ms(da)) / GIORNO_MS);
const giornoDopo = (giorno: string, n: number) =>
  new Date(ms(giorno) + n * GIORNO_MS).toISOString().slice(0, 10);
const arrotonda = (kcal: number) => Math.round(kcal / ARROTONDAMENTO) * ARROTONDAMENTO;

/**
 * Student's t for the 80% interval with `gradi` degrees of freedom (Cornish-Fisher expansion of
 * Z_80): with few weights their noise is itself uncertain, so the interval is wider than with z.
 */
function t80(gradi: number): number {
  const z = Z_80;
  return z + (z ** 3 + z) / (4 * gradi) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * gradi ** 2);
}

const mediana = (valori: number[]) => {
  const o = [...valori].sort((v1, v2) => v1 - v2);
  const m = o.length >> 1;
  return o.length % 2 ? o[m]! : (o[m - 1]! + o[m]!) / 2;
};

/** `YYYY-MM-DD` `mesi` months before, clamped to the end of a shorter month (31 May → 28 Feb). */
export function mesiPrima(giorno: string, mesi: number): string {
  const [a, m, g] = giorno.split("-").map(Number) as [number, number, number];
  const ultimoDelMese = new Date(Date.UTC(a, m - 1 - mesi + 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, m - 1 - mesi, Math.min(g, ultimoDelMese))).toISOString().slice(0, 10);
}

interface Retta {
  pendenza: number;
  intercetta: number;
  /** Standard error of the slope, with the noise floored at OSCILLAZIONE_MINIMA_KG. */
  errorePendenza: number;
  residui: number[];
  oscillazione: number;
}

/** Weighted least-squares line of `y` on `x`. */
function rettaPesata(x: number[], y: number[], w: number[]): Retta {
  const sw = w.reduce((s, v) => s + v, 0);
  const mx = x.reduce((s, v, i) => s + w[i]! * v, 0) / sw;
  const my = y.reduce((s, v, i) => s + w[i]! * v, 0) / sw;
  const sxx = x.reduce((s, v, i) => s + w[i]! * (v - mx) ** 2, 0);
  const sxy = x.reduce((s, v, i) => s + w[i]! * (v - mx) * (y[i]! - my), 0);
  const pendenza = sxy / sxx;
  const intercetta = my - pendenza * mx;
  const residui = y.map((v, i) => v - intercetta - pendenza * x[i]!);
  // Noise of a weight: weighted spread of the residuals, with the n − 2 of a fitted line.
  const n = x.length;
  const varianza = (residui.reduce((s, r, i) => s + w[i]! * r * r, 0) / sw) * (n / (n - 2));
  const oscillazione = Math.max(Math.sqrt(varianza), OSCILLAZIONE_MINIMA_KG);
  const sxx2 = x.reduce((s, v, i) => s + (w[i]! * (v - mx)) ** 2, 0);
  return {
    pendenza,
    intercetta,
    errorePendenza: (oscillazione * Math.sqrt(sxx2)) / sxx,
    residui,
    oscillazione,
  };
}

/**
 * Cumulative energy balance: every weight is compared with the kcal eaten from the first weight to
 * the day before it (a morning weight shows the days before), so between two weekly weights it is
 * the weight change against the kcal of that week. The need is the one that best explains all the
 * weights together: `peso − kcal cumulate / 7700` drops by `need / 7700` a day, a weighted line
 * where a weight counts half every 60 days back, and a weight far from the others counts less
 * (Huber). The interval (about 80%) comes from how much the weights swing around the line.
 *
 * `pesi` are the weights of the window, `kcalPerGiorno` the kcal of each day. A day with no kcal is
 * not recorded, not a fast: it is given the average of the recorded days between the same two
 * weights (or of the whole period, if none). `null` below the thresholds, with an interval wider
 * than ± 100 kcal, or outside 500–10,000.
 */
export function calcolaStima(
  pesi: { giorno: string; kg: number }[],
  kcalPerGiorno: Map<string, number>,
): StimaFabbisogno {
  const ordinati = [...pesi].sort((p1, p2) => p1.giorno.localeCompare(p2.giorno));
  if (ordinati.length < MIN_PESATE) return null;
  const da = ordinati[0]!.giorno;
  const a = ordinati.at(-1)!.giorno;
  const giorni = traGiorni(da, a);
  if (giorni < MIN_GIORNI) return null;

  // The days that count: from the first weight to the day before the last one.
  const kcal = Array.from({ length: giorni }, (_, i) => kcalPerGiorno.get(giornoDopo(da, i)) ?? 0);
  const registrati = kcal.filter((k) => k > 0);
  if (registrati.length < giorni * MIN_COPERTURA) return null;
  const mediaPeriodo = registrati.reduce((s, k) => s + k, 0) / registrati.length;

  // Cumulative kcal up to the day before each weight, with the days not recorded filled in.
  const x = ordinati.map((p) => traGiorni(da, p.giorno));
  const cumulate = [0];
  for (let i = 1; i < x.length; i++) {
    const tratto = kcal.slice(x[i - 1], x[i]);
    const tratti = tratto.filter((k) => k > 0);
    const media = tratti.length ? tratti.reduce((s, k) => s + k, 0) / tratti.length : mediaPeriodo;
    const somma = tratto.reduce((s, k) => s + (k > 0 ? k : media), 0);
    cumulate.push(cumulate[i - 1]! + somma);
  }
  const y = ordinati.map((p, i) => p.kg - cumulate[i]! / KCAL_PER_KG);

  const recenza = x.map((xi) => 0.5 ** ((giorni - xi) / DIMEZZAMENTO_GIORNI));
  let robustezza = x.map(() => 1);
  let retta = rettaPesata(x, y, recenza);
  for (let it = 0; it < ITERAZIONI_ROBUSTE; it++) {
    // Scale from the median of the residuals: an anomalous weight does not inflate it.
    const scala = Math.max(1.4826 * mediana(retta.residui.map(Math.abs)), OSCILLAZIONE_MINIMA_KG);
    const soglia = SOGLIA_ANOMALIA * scala;
    robustezza = retta.residui.map((r) => (Math.abs(r) <= soglia ? 1 : soglia / Math.abs(r)));
    retta = rettaPesata(
      x,
      y,
      recenza.map((w, i) => w * robustezza[i]!),
    );
  }

  const stima = -retta.pendenza * KCAL_PER_KG;
  const semiampiezza = t80(ordinati.length - 2) * KCAL_PER_KG * retta.errorePendenza;
  if (semiampiezza > MAX_SEMIAMPIEZZA) return null;
  const centro = arrotonda(stima);
  if (centro < KCAL_MIN || centro > KCAL_MAX) return null;
  return {
    kcal: centro,
    minimo: arrotonda(stima - semiampiezza),
    massimo: arrotonda(stima + semiampiezza),
    da,
    a,
    giorniRegistrati: registrati.length,
    pesate: ordinati.length,
  };
}

/** The user's estimate, from their weights and diary (see `calcolaStima`). */
export async function stimaFabbisogno(
  em: EntityManager,
  utenteId: string,
): Promise<StimaFabbisogno> {
  const ultimo = await em.findOne(Peso, { utente: utenteId }, { orderBy: { giorno: "desc" } });
  if (!ultimo) return null;
  const pesi = await em.find(
    Peso,
    {
      utente: utenteId,
      giorno: { $gte: mesiPrima(ultimo.giorno, MESI_FINESTRA), $lte: ultimo.giorno },
    },
    { orderBy: { giorno: "asc" } },
  );
  if (pesi.length < MIN_PESATE) return null;

  // Up to the day before the last weight: the kcal of that day do not show in it yet.
  const voci = await em.find(
    Voce,
    { pasto: { utente: utenteId, giorno: { $gte: pesi[0]!.giorno, $lt: ultimo.giorno } } },
    { populate: ["pasto", "alimento"] },
  );
  const kcalPerGiorno = new Map<string, number>();
  for (const v of voci) {
    const giorno = v.pasto.giorno;
    kcalPerGiorno.set(
      giorno,
      (kcalPerGiorno.get(giorno) ?? 0) + valoriVoce(v.alimento, v.quantita).kcal,
    );
  }
  return calcolaStima(
    pesi.map((p) => ({ giorno: p.giorno, kg: p.kg })),
    kcalPerGiorno,
  );
}
