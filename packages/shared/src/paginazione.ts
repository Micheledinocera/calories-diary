import { z } from "zod";

/** Query of the paged lists. */
export const paginazioneSchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(200).default(100),
});

export type Paginazione = z.output<typeof paginazioneSchema>;

/** The orders of the removed sorts, still sent by clients not yet updated. */
const ordiniTolti = new Set(["recenti", "nome", "nomeDesc", "inseritiRecenti", "inseritiLontani"]);

/**
 * Order of the food and favorite meal lists, the same for both: most used by the user (then
 * last used, then name), or by kcal (per 100 g/ml for a food, the whole meal for a favorite meal),
 * lowest or highest first. The search box replaces the A-Z orders.
 * A removed order falls back to the default, so an old cached client keeps working.
 */
export const ordineElencoSchema = z.preprocess(
  (v) => (typeof v === "string" && ordiniTolti.has(v) ? "uso" : v),
  z.enum(["uso", "kcal", "kcalDesc"]),
);

export type OrdineElenco = z.output<typeof ordineElencoSchema>;

/** One page of a list: `totale` counts the items of every page. */
export const paginaSchema = <T extends z.ZodType>(elemento: T) =>
  z.object({
    elementi: z.array(elemento),
    totale: z.int().nonnegative(),
    pagina: z.int().positive(),
  });

export interface Pagina<T> {
  elementi: T[];
  totale: number;
  pagina: number;
}
