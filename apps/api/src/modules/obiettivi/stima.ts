import type { EntityManager } from "@mikro-orm/postgresql";
import type { StimaFabbisogno } from "@calories-diary/shared";
import { Peso } from "../diario/peso.entity.js";
import { valoriVoce } from "../diario/valori.js";
import { Voce } from "../diario/voce.entity.js";

/** kcal of a kg of body weight: the gap between eaten kcal and need, turned into weight. */
export const KCAL_PER_KG = 7700;
/** The window goes back from the last weight at most this many months. */
export const MESI_FINESTRA = 3;
/** Below these thresholds, in the window, there is no estimate. */
export const MIN_GIORNI_REGISTRATI = 14;
export const MIN_PESATE = 3;
/** The estimate is shown rounded: it is a rough value. */
const ARROTONDAMENTO = 50;
/** Same limits as the need set by hand (`obiettiviSchema`): outside, the data are not plausible. */
const KCAL_MIN = 500;
const KCAL_MAX = 10_000;

const GIORNO_MS = 86_400_000;
const ms = (giorno: string) => Date.parse(`${giorno}T00:00:00Z`);

/** `YYYY-MM-DD` `mesi` months before, clamped to the end of a shorter month (31 May → 28 Feb). */
export function mesiPrima(giorno: string, mesi: number): string {
  const [a, m, g] = giorno.split("-").map(Number) as [number, number, number];
  const ultimoDelMese = new Date(Date.UTC(a, m - 1 - mesi + 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, m - 1 - mesi, Math.min(g, ultimoDelMese))).toISOString().slice(0, 10);
}

/** Slope of the least-squares line of the weights, in kg per day. */
function pendenza(pesi: { giorno: string; kg: number }[]): number {
  const punti = pesi.map((p) => ({ x: (ms(p.giorno) - ms(pesi[0]!.giorno)) / GIORNO_MS, y: p.kg }));
  const mx = punti.reduce((s, p) => s + p.x, 0) / punti.length;
  const my = punti.reduce((s, p) => s + p.y, 0) / punti.length;
  const num = punti.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
  const den = punti.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  return num / den;
}

/**
 * Energy balance: need ≈ average kcal of the recorded days − weight trend × 7700. `pesi` are the
 * weights of the window (from the first weight within 3 months of the last one, to the last one),
 * `kcalPerGiorno` the kcal of each day. Only days with kcal between the first and the last weight
 * count: a day not recorded is left out, not taken as a fast.
 */
export function calcolaStima(
  pesi: { giorno: string; kg: number }[],
  kcalPerGiorno: Map<string, number>,
): StimaFabbisogno {
  const ordinati = [...pesi].sort((p1, p2) => p1.giorno.localeCompare(p2.giorno));
  if (ordinati.length < MIN_PESATE) return null;
  const da = ordinati[0]!.giorno;
  const a = ordinati.at(-1)!.giorno;

  const registrati = [...kcalPerGiorno].filter(([g, kcal]) => kcal > 0 && g >= da && g <= a);
  if (registrati.length < MIN_GIORNI_REGISTRATI) return null;
  const media = registrati.reduce((s, [, kcal]) => s + kcal, 0) / registrati.length;

  const stima = media - pendenza(ordinati) * KCAL_PER_KG;
  const kcal = Math.round(stima / ARROTONDAMENTO) * ARROTONDAMENTO;
  if (kcal < KCAL_MIN || kcal > KCAL_MAX) return null;
  return { kcal, da, a, giorniRegistrati: registrati.length, pesate: ordinati.length };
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

  const voci = await em.find(
    Voce,
    { pasto: { utente: utenteId, giorno: { $gte: pesi[0]!.giorno, $lte: ultimo.giorno } } },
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
