import type { Giornata, Obiettivi, Valori } from "@calories-diary/shared";
import { formattaValore } from "./alimenti";
import {
  formattaGiorno,
  mediaKcal,
  nomiPasti,
  ripartizioneGiorno,
  scartoConPercentuale,
  scartoFabbisogno,
} from "./diario";

const macro = [
  { chiave: "carboidrati", etichetta: "Carboidrati" },
  { chiave: "grassi", etichetta: "Grassi" },
  { chiave: "proteine", etichetta: "Proteine" },
] as const;

const kcal = (v: number) => formattaValore(Math.round(v));
const grammi = (v: number) => `${formattaValore(v)} g`;

/** A food name can contain `|` or markdown characters: they would break the table. */
const testo = (s: string) => s.replace(/([\\|*_`[\]<>])/g, "\\$1");

const riga = (celle: string[]) => `| ${celle.join(" | ")} |`;

const intestazione = [
  riga(["Alimento", "Quantità", "kcal", ...macro.map((m) => m.etichetta)]),
  "| --- | ---: | ---: | ---: | ---: | ---: |",
];

const celleValori = (v: Valori) => [kcal(v.kcal), ...macro.map((m) => grammi(v[m.chiave]))];

/**
 * kcal against the daily need, e.g. "1850 kcal su 2000 (150 in meno)"; with `percentuale`, the
 * gap also as a share of the need, as for the average: "(150 in meno · −8%)".
 */
function confrontoKcal(
  valore: number,
  fabbisogno: number | null,
  { percentuale = false } = {},
): string {
  const base = `${kcal(valore)} kcal`;
  if (!fabbisogno) return base;
  const scarto = percentuale
    ? scartoConPercentuale(valore, fabbisogno)
    : scartoFabbisogno(valore, fabbisogno);
  return `${base} su ${kcal(fabbisogno)} (${scarto})`;
}

/**
 * Average kcal per day against the need, over the days with entries: an estimate of the period.
 * Only with a need and more than one day; null if no day has entries.
 */
function rigaMedia(giornate: Giornata[], fabbisogno: number | null): string | null {
  const media = mediaKcal(giornate.map((g) => g.totali));
  if (!fabbisogno || giornate.length < 2 || !media) return null;
  return `**Media giornaliera**: ${confrontoKcal(media.media, fabbisogno, { percentuale: true })} · ${media.giorni} ${media.giorni === 1 ? "giorno registrato" : "giorni registrati"} su ${giornate.length}`;
}

/** Grams and share of kcal of each macro against the target split. */
function confrontoMacro(v: Valori, obiettivi: Obiettivi): string {
  const quote = ripartizioneGiorno(v);
  return macro
    .map((m) => {
      const quota = quote ? `${Math.round(quote[m.chiave])}%` : "–";
      return `${m.etichetta} ${grammi(v[m.chiave])} (${quota}, obiettivo ${obiettivi.ripartizione[m.chiave]}%)`;
    })
    .join(" · ");
}

function sezioneGiorno(g: Giornata, obiettivi: Obiettivi): string[] {
  const titolo = formattaGiorno(g.giorno);
  const righe = [`## ${titolo.charAt(0).toUpperCase()}${titolo.slice(1)}`, ""];
  const pasti = g.pasti.filter((p) => p.voci.length);
  if (!pasti.length) return [...righe, "Nessun alimento registrato.", ""];

  righe.push(
    `**Totale: ${confrontoKcal(g.totali.kcal, obiettivi.fabbisogno)}**`,
    "",
    confrontoMacro(g.totali, obiettivi),
    "",
  );
  for (const pasto of pasti) {
    righe.push(
      `### ${nomiPasti[pasto.tipo]} — ${kcal(pasto.totali.kcal)} kcal`,
      "",
      ...intestazione,
    );
    for (const voce of pasto.voci) {
      const nome = voce.alimento.marca
        ? `${voce.alimento.nome} (${voce.alimento.marca})`
        : voce.alimento.nome;
      righe.push(
        riga([
          testo(nome),
          `${formattaValore(voce.quantita)} ${voce.alimento.unitaBase}`,
          ...celleValori(voce.valori),
        ]),
      );
    }
    righe.push(riga(["**Totale**", "", ...celleValori(pasto.totali).map((c) => `**${c}**`)]), "");
  }
  return righe;
}

/**
 * Markdown of the given days, to share or convert to PDF: goals, a summary table and, for each
 * day, totals against the goals and the foods of every meal. Days are sorted by date.
 */
export function markdownDiario(giornate: Giornata[], obiettivi: Obiettivi): string {
  const ordinate = [...giornate].sort((a, b) => a.giorno.localeCompare(b.giorno));
  const prima = ordinate[0];
  const ultima = ordinate.at(-1);
  if (!prima || !ultima) return "";

  const periodo =
    prima === ultima
      ? formattaGiorno(prima.giorno)
      : `dal ${formattaGiorno(prima.giorno)} al ${formattaGiorno(ultima.giorno)}`;
  const { carboidrati, grassi, proteine } = obiettivi.ripartizione;

  const righe = [
    "# Diario alimentare",
    "",
    `Periodo: ${periodo}`,
    "",
    `**Obiettivi**: fabbisogno ${obiettivi.fabbisogno ? `${kcal(obiettivi.fabbisogno)} kcal` : "non impostato"} · ripartizione carboidrati ${carboidrati}%, grassi ${grassi}%, proteine ${proteine}%`,
    "",
  ];
  const media = rigaMedia(ordinate, obiettivi.fabbisogno);
  if (media) righe.push(media, "");

  if (ordinate.length > 1) {
    righe.push(
      "## Riepilogo",
      "",
      riga(["Giorno", "kcal", ...macro.map((m) => m.etichetta)]),
      "| --- | ---: | ---: | ---: | ---: |",
      ...ordinate.map((g) => riga([formattaGiorno(g.giorno), ...celleValori(g.totali)])),
      "",
    );
  }

  for (const g of ordinate) righe.push(...sezioneGiorno(g, obiettivi));
  return `${righe.join("\n").trimEnd()}\n`;
}
