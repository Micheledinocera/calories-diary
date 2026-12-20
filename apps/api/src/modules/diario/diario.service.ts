import { UniqueConstraintViolationException } from "@mikro-orm/core";
import type { EntityManager } from "@mikro-orm/postgresql";
import {
  tipiPasto,
  tipiPastoPrincipali,
  type AggiuntaPreferito,
  type Giornata,
  type NuovaVoce,
  type Pasto as PastoDto,
  type RiepilogoGiorno,
  type TipoPasto,
  type Valori,
  type Voce as VoceDto,
} from "@calories-diary/shared";
import { ErroreApp, nonTrovato } from "../../lib/errori.js";
import { Alimento } from "../alimenti/alimento.entity.js";
import { usoDi, usoPer } from "../alimenti/uso.js";
import { PastoPreferito } from "../pasti-preferiti/pasto-preferito.entity.js";
import { UsoPastoPreferito } from "../pasti-preferiti/uso-pasto-preferito.entity.js";
import { VocePreferita } from "../pasti-preferiti/voce-preferita.entity.js";
import { Pasto } from "./pasto.entity.js";
import { Peso } from "./peso.entity.js";
import { archiviatoPer, somma, valoriVoce, versoDtoVoce, zero } from "./valori.js";
import { Voce } from "./voce.entity.js";

const principale = (tipo: TipoPasto) => tipo !== "spuntino";

/** Position of a main meal among the main meals (colazione 0, pranzo 1, cena 2). */
const rango = (tipo: TipoPasto) => tipiPasto.indexOf(tipo);

/** `YYYY-MM-DD` of the day before, computed in UTC to avoid DST surprises. */
function giornoPrima(giorno: string): string {
  const data = new Date(`${giorno}T00:00:00Z`);
  data.setUTCDate(data.getUTCDate() - 1);
  return data.toISOString().slice(0, 10);
}

const pastoNonTrovato = () => nonTrovato("Pasto non trovato");
const voceNonTrovata = () => nonTrovato("Voce non trovata");

export function creaDiarioService(em: EntityManager) {
  const pastiDelGiorno = (utenteId: string, giorno: string) =>
    em.find(
      Pasto,
      { utente: utenteId, giorno },
      {
        populate: ["voci.alimento.usi", "preferito"],
        orderBy: { ordine: "asc", creatoIl: "asc" },
      },
    );

  /** The day as the client shows it: main meals not yet saved are added empty, in their place. */
  async function giornata(utenteId: string, giorno: string): Promise<Giornata> {
    const salvati = await pastiDelGiorno(utenteId, giorno);
    const pasti: PastoDto[] = salvati.map((pasto) => {
      const voci: VoceDto[] = pasto.voci
        .getItems()
        .map((v) => ({ id: v.id, ...versoDtoVoce(v.alimento, v.quantita, utenteId) }));
      return {
        id: pasto.id,
        tipo: pasto.tipo,
        voci,
        totali: somma(voci.map((v) => v.valori)),
        suggerite: [],
        preferito: pasto.preferito
          ? {
              id: pasto.preferito.id,
              nome: pasto.preferito.nome,
              mio: pasto.preferito.autore.id === utenteId,
            }
          : null,
      };
    });

    for (const tipo of tipiPastoPrincipali) {
      if (pasti.some((p) => p.tipo === tipo)) continue;
      const vuoto: PastoDto = {
        id: null,
        tipo,
        voci: [],
        totali: zero(),
        suggerite: [],
        preferito: null,
      };
      const dopo = pasti.findIndex((p) => principale(p.tipo) && rango(p.tipo) > rango(tipo));
      pasti.splice(dopo === -1 ? pasti.length : dopo, 0, vuoto);
    }

    // An empty main meal proposes what the same meal had the day before (archived foods excluded).
    const vuoti = pasti.filter((p) => principale(p.tipo) && !p.voci.length);
    if (vuoti.length) {
      const ieri = await pastiDelGiorno(utenteId, giornoPrima(giorno));
      for (const pasto of vuoti) {
        const stesso = ieri.find((p) => p.tipo === pasto.tipo);
        pasto.suggerite = (stesso?.voci.getItems() ?? [])
          .filter((v) => !archiviatoPer(v.alimento, utenteId))
          .map((v) => versoDtoVoce(v.alimento, v.quantita, utenteId));
      }
    }

    const peso = await em.findOne(Peso, { utente: utenteId, giorno });
    return { giorno, pasti, totali: somma(pasti.map((p) => p.totali)), peso: peso?.kg ?? null };
  }

  /** The saved meals of the day, with the missing main meals created, and the next free position. */
  async function pastiConPrincipali(utenteId: string, giorno: string) {
    const pasti: Pasto[] = await pastiDelGiorno(utenteId, giorno);
    let ordine = pasti.reduce((max, p) => Math.max(max, p.ordine + 1), 0);
    for (const tipo of tipiPastoPrincipali) {
      if (!pasti.some((p) => p.tipo === tipo)) {
        pasti.push(em.create(Pasto, { utente: utenteId, giorno, tipo, ordine: ordine++ }));
      }
    }
    return { pasti, ordine };
  }

  /** Foods of the shared pool, by id, with their uses: a missing one is "not found". */
  async function alimentiDaId(voci: NuovaVoce[]) {
    const ids = [...new Set(voci.map((v) => v.alimento))];
    if (!ids.length) return new Map<string, Alimento>();
    const alimenti = await em.find(Alimento, { id: { $in: ids } }, { populate: ["usi"] });
    if (alimenti.length !== ids.length) throw nonTrovato("Alimento non trovato");
    return new Map(alimenti.map((a) => [a.id, a]));
  }

  /**
   * Adds the entries and updates "Recenti" and "Più usati" of their foods (flush is up to the
   * caller). The meal changes, so it no longer matches its favorite meal.
   */
  async function aggiungiVoci(utenteId: string, pasto: Pasto, voci: NuovaVoce[]) {
    const alimenti = await alimentiDaId(voci);
    const adesso = new Date();
    pasto.preferito = null;
    voci.forEach(({ alimento: id, quantita }, i) => {
      const alimento = alimenti.get(id)!;
      // Entries are listed by creation time: 1 ms apart, those added together keep their order.
      em.create(Voce, { pasto, alimento, quantita, creatoIl: new Date(adesso.getTime() + i) });
      const uso = usoPer(em, alimento, utenteId);
      uso.utilizzi += 1;
      uso.ultimoUso = adesso;
    });
  }

  /** The use count goes back down, so a food no longer in any diary can be deleted again. */
  function togliUtilizzo(utenteId: string, alimento: Alimento) {
    const uso = usoDi(alimento, utenteId);
    if (uso) uso.utilizzi = Math.max(0, uso.utilizzi - 1);
  }

  /** Two concurrent first writes of the same day would both create the main meals. */
  async function salva() {
    try {
      await em.flush();
    } catch (err) {
      if (!(err instanceof UniqueConstraintViolationException)) throw err;
      throw new ErroreApp(409, "CONFLITTO", "Il giorno è stato modificato nel frattempo: riprova");
    }
  }

  async function caricaPasto(utenteId: string, id: string) {
    const pasto = await em.findOne(
      Pasto,
      { id, utente: utenteId },
      { populate: ["voci.alimento.usi", "preferito"] },
    );
    // Another user's meal is "not found", to avoid revealing that it exists.
    if (!pasto) throw pastoNonTrovato();
    return pasto;
  }

  async function caricaVoce(utenteId: string, id: string) {
    const voce = await em.findOne(
      Voce,
      { id, pasto: { utente: utenteId } },
      { populate: ["pasto", "alimento.usi"] },
    );
    if (!voce) throw voceNonTrovata();
    return voce;
  }

  return {
    giornata,

    /**
     * Days with at least one entry or a weight in the interval, with their totals and weight
     * (for the calendar).
     */
    async riepiloghi(utenteId: string, da: string, a: string): Promise<RiepilogoGiorno[]> {
      const intervallo = { $gte: da, $lte: a };
      const voci = await em.find(
        Voce,
        { pasto: { utente: utenteId, giorno: intervallo } },
        { populate: ["pasto", "alimento"] },
      );
      const pesi = await em.find(Peso, { utente: utenteId, giorno: intervallo });
      const perGiorno = new Map<string, { valori: Valori[]; peso: number | null }>();
      const voceGiorno = (giorno: string) => {
        let g = perGiorno.get(giorno);
        if (!g) perGiorno.set(giorno, (g = { valori: [], peso: null }));
        return g;
      };
      for (const v of voci)
        voceGiorno(v.pasto.giorno).valori.push(valoriVoce(v.alimento, v.quantita));
      for (const p of pesi) voceGiorno(p.giorno).peso = p.kg;
      return [...perGiorno]
        .sort(([g1], [g2]) => g1.localeCompare(g2))
        .map(([giorno, { valori, peso }]) => ({ giorno, totali: somma(valori), peso }));
    },

    /** Sets the weight of the day (one per day): a second call changes it. Rounded to 0.1 kg. */
    async salvaPeso(utenteId: string, giorno: string, kg: number): Promise<Giornata> {
      const arrotondato = Math.round(kg * 10) / 10;
      const peso = await em.findOne(Peso, { utente: utenteId, giorno });
      if (peso) peso.kg = arrotondato;
      else em.create(Peso, { utente: utenteId, giorno, kg: arrotondato });
      await salva();
      em.clear();
      return giornata(utenteId, giorno);
    },

    /** Removes the weight of the day; nothing to do if there is none. */
    async eliminaPeso(utenteId: string, giorno: string): Promise<Giornata> {
      await em.nativeDelete(Peso, { utente: utenteId, giorno });
      em.clear();
      return giornata(utenteId, giorno);
    },

    /**
     * Saves a meal with its entries. The first write of a day saves colazione, pranzo and cena
     * too, so every meal has an id before snacks are moved among them. A main meal already
     * saved is reused; a snack is always new, at the end of the day.
     */
    async aggiungiPasto(
      utenteId: string,
      giorno: string,
      tipo: TipoPasto,
      voci: NuovaVoce[],
    ): Promise<Giornata> {
      const { pasti, ordine } = await pastiConPrincipali(utenteId, giorno);
      const pasto =
        tipo === "spuntino"
          ? em.create(Pasto, { utente: utenteId, giorno, tipo, ordine })
          : pasti.find((p) => p.tipo === tipo)!;
      await aggiungiVoci(utenteId, pasto, voci);
      await salva();
      em.clear();
      return giornata(utenteId, giorno);
    },

    /**
     * Fills an empty meal, a saved meal (`pasto`, needed for a snack) or the meal `tipo`, with a
     * favorite meal, also another user's. Foods archived by the user are left out, as in "Come
     * ieri": the meal is then not identical to the favorite, so it stays unlinked. With
     * `sostituisci` the entries of a meal that has some are replaced.
     */
    async aggiungiPreferito(
      utenteId: string,
      giorno: string,
      { preferito, tipo, pasto: pastoId, sostituisci }: AggiuntaPreferito,
    ): Promise<Giornata> {
      const salvato = await em.findOne(
        PastoPreferito,
        { id: preferito },
        { populate: ["voci.alimento.usi"] },
      );
      if (!salvato) throw nonTrovato("Pasto preferito non trovato");
      const voci = salvato.voci
        .getItems()
        .filter((v) => !archiviatoPer(v.alimento, utenteId))
        .map((v) => ({ alimento: v.alimento.id, quantita: v.quantita }));
      if (!voci.length) {
        throw new ErroreApp(409, "PREFERITO_VUOTO", "Hai archiviato tutti gli alimenti del pasto");
      }

      let pasto: Pasto;
      if (pastoId) {
        pasto = await caricaPasto(utenteId, pastoId);
      } else {
        const { pasti, ordine } = await pastiConPrincipali(utenteId, giorno);
        pasto =
          tipo === "spuntino"
            ? em.create(Pasto, { utente: utenteId, giorno, tipo, ordine })
            : pasti.find((p) => p.tipo === tipo)!;
      }
      if (pasto.voci.length && !sostituisci) {
        throw new ErroreApp(
          409,
          "PASTO_NON_VUOTO",
          "Un pasto preferito si aggiunge solo a un pasto vuoto",
        );
      }
      // Replacing ("Usa questo" of the comparison): the old entries go, as in svuotaPasto, in the
      // same write as the new ones.
      for (const voce of pasto.voci.getItems()) {
        togliUtilizzo(utenteId, voce.alimento);
        em.remove(voce);
      }
      await aggiungiVoci(utenteId, pasto, voci);
      if (voci.length === salvato.voci.length) pasto.preferito = salvato;
      // "Più usati" of the favorite meals: every addition counts, also with archived foods left
      // out, and removing the meal later does not take it back.
      const uso =
        (await em.findOne(UsoPastoPreferito, { utente: utenteId, pastoPreferito: salvato })) ??
        em.create(UsoPastoPreferito, { utente: utenteId, pastoPreferito: salvato });
      uso.utilizzi += 1;
      uso.ultimoUso = new Date();
      await salva();
      em.clear();
      return giornata(utenteId, pasto.giorno);
    },

    /** Saves the meal as a new favorite meal and links them. Already linked: nothing to do. */
    async salvaPreferito(utenteId: string, id: string, nome: string): Promise<Giornata> {
      const pasto = await caricaPasto(utenteId, id);
      if (!pasto.voci.length) {
        throw new ErroreApp(409, "PASTO_VUOTO", "Il pasto non ha alimenti da salvare");
      }
      if (!pasto.preferito) {
        const preferito = em.create(PastoPreferito, { autore: utenteId, nome });
        pasto.voci.getItems().forEach(({ alimento, quantita }, ordine) => {
          em.create(VocePreferita, { pastoPreferito: preferito, alimento, quantita, ordine });
        });
        pasto.preferito = preferito;
        await em.flush();
        em.clear();
      }
      return giornata(utenteId, pasto.giorno);
    },

    /**
     * The star off. The user's own favorite meal is deleted (the meals linked to it just lose the
     * link); another user's stays, so only this meal is unlinked.
     */
    async togliPreferito(utenteId: string, id: string): Promise<Giornata> {
      const pasto = await caricaPasto(utenteId, id);
      const { preferito } = pasto;
      if (preferito) {
        pasto.preferito = null;
        if (preferito.autore.id === utenteId) em.remove(preferito);
        await em.flush();
        em.clear();
      }
      return giornata(utenteId, pasto.giorno);
    },

    /**
     * Adds the entries of the day `da` to `giorno`, keeping what is already there: each main meal
     * goes into the same meal, each snack becomes a new snack at the end. Foods archived by the
     * user are left out, as in "Come ieri".
     */
    async copiaGiorno(utenteId: string, giorno: string, da: string): Promise<Giornata> {
      if (da === giorno) {
        throw new ErroreApp(400, "STESSO_GIORNO", "Scegli un giorno diverso da questo");
      }
      const origine = (await pastiDelGiorno(utenteId, da))
        .map((pasto) => ({
          tipo: pasto.tipo,
          voci: pasto.voci
            .getItems()
            .filter((v) => !archiviatoPer(v.alimento, utenteId))
            .map((v) => ({ alimento: v.alimento.id, quantita: v.quantita })),
        }))
        .filter(({ voci }) => voci.length);
      if (!origine.length) {
        throw new ErroreApp(409, "GIORNO_VUOTO", "Il giorno scelto non ha alimenti da copiare");
      }

      const destinazione = await pastiConPrincipali(utenteId, giorno);
      let ordine = destinazione.ordine;
      for (const { tipo, voci } of origine) {
        const pasto =
          tipo === "spuntino"
            ? em.create(Pasto, { utente: utenteId, giorno, tipo, ordine: ordine++ })
            : destinazione.pasti.find((p) => p.tipo === tipo)!;
        await aggiungiVoci(utenteId, pasto, voci);
      }
      await salva();
      em.clear();
      return giornata(utenteId, giorno);
    },

    /** Only snacks can be removed: main meals are always in the day (emptied, at most). */
    async eliminaPasto(utenteId: string, id: string): Promise<Giornata> {
      const pasto = await caricaPasto(utenteId, id);
      if (principale(pasto.tipo)) {
        throw new ErroreApp(409, "PASTO_NON_ELIMINABILE", "Si possono eliminare solo gli spuntini");
      }
      pasto.voci.getItems().forEach((v) => togliUtilizzo(utenteId, v.alimento));
      em.remove(pasto);
      await em.flush();
      em.clear();
      return giornata(utenteId, pasto.giorno);
    },

    /** Removes every entry of the meal, which stays in the day (a snack too) and loses its favorite. */
    async svuotaPasto(utenteId: string, id: string): Promise<Giornata> {
      const pasto = await caricaPasto(utenteId, id);
      for (const voce of pasto.voci.getItems()) {
        togliUtilizzo(utenteId, voce.alimento);
        em.remove(voce);
      }
      pasto.preferito = null;
      await em.flush();
      em.clear();
      return giornata(utenteId, pasto.giorno);
    },

    /** `ids` must be every saved meal of the day, with colazione, pranzo and cena in order. */
    async ordina(utenteId: string, giorno: string, ids: string[]): Promise<Giornata> {
      const pasti = await pastiDelGiorno(utenteId, giorno);
      const perId = new Map(pasti.map((p) => [p.id, p]));
      const ordinati = ids.map((id) => perId.get(id));
      const principali = ordinati.filter((p) => p && principale(p.tipo)).map((p) => rango(p!.tipo));
      if (
        ids.length !== pasti.length ||
        ordinati.some((p) => !p) ||
        principali.some((r, i) => i > 0 && r < principali[i - 1]!)
      ) {
        throw new ErroreApp(
          400,
          "ORDINE_NON_VALIDO",
          "Servono tutti i pasti del giorno, con colazione, pranzo e cena nel loro ordine",
        );
      }
      ordinati.forEach((p, i) => (p!.ordine = i));
      await em.flush();
      em.clear();
      return giornata(utenteId, giorno);
    },

    async aggiungiVoce(utenteId: string, pastoId: string, voce: NuovaVoce): Promise<Giornata> {
      const pasto = await caricaPasto(utenteId, pastoId);
      await aggiungiVoci(utenteId, pasto, [voce]);
      await em.flush();
      em.clear();
      return giornata(utenteId, pasto.giorno);
    },

    async modificaVoce(utenteId: string, id: string, quantita: number): Promise<Giornata> {
      const voce = await caricaVoce(utenteId, id);
      if (voce.quantita !== quantita) voce.pasto.preferito = null;
      voce.quantita = quantita;
      await em.flush();
      em.clear();
      return giornata(utenteId, voce.pasto.giorno);
    },

    async eliminaVoce(utenteId: string, id: string): Promise<Giornata> {
      const voce = await caricaVoce(utenteId, id);
      togliUtilizzo(utenteId, voce.alimento);
      voce.pasto.preferito = null;
      em.remove(voce);
      await em.flush();
      em.clear();
      return giornata(utenteId, voce.pasto.giorno);
    },
  };
}
