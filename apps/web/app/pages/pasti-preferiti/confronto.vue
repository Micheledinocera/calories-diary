<script setup lang="ts">
import type { PastoPreferito, TipoPasto, Valori } from "@calories-diary/shared";

/**
 * Favorite meals side by side. Query: `piatti` (ids, comma separated). From a meal of the diary
 * also `giorno`, `tipo` and `pasto` (its id, when saved): the meal as it is now is the first
 * column, a "Giornata" row says how the day would end with each favorite meal, and "Usa questo"
 * replaces the meal with it.
 */
const route = useRoute();
const router = useRouter();
const toast = useToast();
const conferma = useConferma();
const diario = useDiario();
const { trova } = usePastiPreferiti();

const testo = (v: unknown) => (typeof v === "string" && v ? v : null);
const giorno = computed(() => testo(route.query.giorno));
const tipo = computed(() => testo(route.query.tipo) as TipoPasto | null);
const pastoId = computed(() => testo(route.query.pasto));
const conPasto = computed(() => !!giorno.value && !!tipo.value);
const massimo = computed(() => (conPasto.value ? MAX_PIATTI_CON_PASTO : MAX_PIATTI));
const ids = computed(() =>
  (testo(route.query.piatti) ?? "").split(",").filter(Boolean).slice(0, massimo.value),
);

// The day under the same key as the diary: after "Usa questo" the diary shows the new day.
const { data: giornata } = useAsyncData(
  () => `giornata-${giorno.value}`,
  () => (giorno.value ? diario.giornata(giorno.value) : Promise.resolve(null)),
);
const { data: obiettivi } = useAsyncData("obiettivi", () => diario.obiettivi());

const {
  data: piatti,
  status,
  error,
  refresh,
} = useAsyncData(
  () => `confronto-piatti-${ids.value.join(",")}`,
  () => Promise.all(ids.value.map((id) => trova(id))),
);

const pasto = computed(() => {
  const pasti = giornata.value?.pasti ?? [];
  return pastoId.value
    ? pasti.find((p) => p.id === pastoId.value)
    : pasti.find((p) => p.tipo === tipo.value);
});
const nomePasto = computed(() => (tipo.value ? nomiPasti[tipo.value] : ""));
const fabbisogno = computed(() => obiettivi.value?.fabbisogno ?? null);

interface Colonna {
  chiave: string;
  titolo: string;
  sottotitolo: string;
  totali: Valori;
  /** kcal of the day with this column as the meal; only from a meal of the diary. */
  giornata: number | null;
  piatto: PastoPreferito | null;
}

const colonne = computed<Colonna[]>(() => {
  const giorno = giornata.value?.totali.kcal;
  const attuale = pasto.value;
  const kcalPasto = attuale?.totali.kcal ?? 0;
  const prima: Colonna[] =
    conPasto.value && giorno !== undefined
      ? [
          {
            chiave: "attuale",
            titolo: nomePasto.value,
            sottotitolo: attuale?.voci.length ? "Adesso" : "Adesso, vuoto",
            totali: attuale?.totali ?? { kcal: 0, proteine: 0, carboidrati: 0, grassi: 0 },
            giornata: giorno,
            piatto: null,
          },
        ]
      : [];
  return [
    ...prima,
    ...(piatti.value ?? []).map((p): Colonna => {
      // In the day, what the diary would really add: archived foods are skipped.
      const { totali, saltate } = conPasto.value
        ? totaliUsabili(p)
        : { totali: p.totali, saltate: 0 };
      return {
        chiave: p.id,
        titolo: p.nome,
        sottotitolo: saltate
          ? `${numeroAlimenti(p.voci.length - saltate)}, ${saltate} archiviati esclusi`
          : numeroAlimenti(p.voci.length),
        totali,
        giornata: giorno === undefined ? null : kcalGiornataCon(giorno, kcalPasto, totali.kcal),
        piatto: p,
      };
    }),
  ];
});

const evidenziati = computed(() =>
  Object.fromEntries(
    righeConfronto.map((r) => [
      r.chiave,
      migliori(
        colonne.value.map((c) => c.totali[r.chiave]),
        r.meglio,
      ),
    ]),
  ),
);

const griglia = computed(() => ({
  gridTemplateColumns: `auto repeat(${colonne.value.length}, minmax(0, 1fr))`,
}));

function aggiornaPiatti(nuovi: string[]) {
  router.replace({ query: { ...route.query, piatti: nuovi.join(",") || undefined } });
}

const scelta = ref(false);
function aggiungi(id: string) {
  if (!ids.value.includes(id)) aggiornaPiatti([...ids.value, id]);
}
const togli = (id: string) => aggiornaPiatti(ids.value.filter((i) => i !== id));

const indietro = computed(() => (giorno.value ? `/diario/${giorno.value}` : "/pasti-preferiti"));

const inCorso = ref(false);
async function usa(piatto: PastoPreferito) {
  if (!giorno.value || !tipo.value) return;
  if (
    pasto.value?.voci.length &&
    !(await conferma({
      titolo: `Sostituire ${nomePasto.value.toLowerCase()}?`,
      descrizione: `Gli alimenti di adesso vengono tolti e al loro posto va "${piatto.nome}".`,
      azione: "Sostituisci",
      icona: "i-lucide-replace",
    }))
  )
    return;
  inCorso.value = true;
  try {
    giornata.value = await diario.aggiungiPreferito(giorno.value, {
      preferito: piatto.id,
      tipo: tipo.value,
      pasto: pastoId.value ?? undefined,
      sostituisci: true,
    });
    toast.add({
      title: `${nomePasto.value}: ${piatto.nome}`,
      color: "success",
      icon: "i-lucide-check",
    });
    await navigateTo(indietro.value);
  } catch (err) {
    const errore = err as ErroreNormalizzato;
    toast.add({ title: errore.messaggio, color: "error", icon: "i-lucide-circle-alert" });
  } finally {
    inCorso.value = false;
  }
}

const errore = computed(() => (error.value ? normalizzaErrore(error.value) : null));
const titoloScelta = computed(() =>
  conPasto.value ? `Confronta con ${nomePasto.value.toLowerCase()}` : "Aggiungi al confronto",
);
</script>

<template>
  <UContainer class="py-6 max-w-xl space-y-4">
    <div class="flex items-center gap-1">
      <UButton
        icon="i-lucide-arrow-left"
        variant="ghost"
        color="neutral"
        :to="indietro"
        aria-label="Indietro"
      />
      <div class="min-w-0">
        <h1 class="text-2xl font-bold text-highlighted truncate">Confronta</h1>
        <p class="text-sm text-muted truncate">
          {{
            conPasto && giorno
              ? `${nomePasto} di ${formattaGiorno(giorno).toLowerCase()}`
              : "Pasti preferiti"
          }}
        </p>
      </div>
    </div>

    <UAlert
      v-if="errore"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :title="errore.messaggio"
      :actions="[{ label: 'Riprova', onClick: () => refresh() }]"
    />

    <UCard v-else-if="colonne.length" :ui="{ body: 'p-3 sm:p-4' }">
      <div class="grid items-start tabular-nums" :style="griglia" :aria-busy="status === 'pending'">
        <!-- Header: names, then how many foods and a remove button on the favorite meals. -->
        <span />
        <div v-for="c in colonne" :key="c.chiave" class="min-w-0 text-end ps-2 pb-2">
          <span
            class="block font-semibold text-highlighted text-sm leading-tight line-clamp-3 break-words hyphens-auto"
          >
            {{ c.titolo }}
          </span>
          <div class="flex items-start justify-end gap-0.5 mt-0.5">
            <span class="text-xs text-muted leading-tight">{{ c.sottotitolo }}</span>
            <UButton
              v-if="c.piatto"
              icon="i-lucide-x"
              variant="link"
              color="neutral"
              size="xs"
              class="-me-1 -my-0.5 p-0.5 shrink-0"
              :aria-label="`Togli ${c.titolo} dal confronto`"
              @click="togli(c.chiave)"
            />
          </div>
        </div>

        <template v-for="r in righeConfronto" :key="r.chiave">
          <span class="text-sm text-muted py-1.5 pe-2 border-t border-default">
            {{ r.etichetta }}
          </span>
          <span
            v-for="(c, i) in colonne"
            :key="c.chiave"
            class="text-end ps-2 py-1.5 border-t border-default"
          >
            <span
              class="inline-block rounded px-1"
              :class="
                evidenziati[r.chiave]?.has(i)
                  ? 'bg-ok-tenue text-ok font-semibold'
                  : r.chiave === 'kcal'
                    ? 'font-semibold text-highlighted'
                    : ''
              "
            >
              {{ formattaValore(Math.round(c.totali[r.chiave])) }}{{ r.unita }}
            </span>
          </span>
        </template>

        <!-- From a meal of the diary: the day with each column, against the need. -->
        <template v-if="conPasto">
          <span class="text-sm font-medium text-highlighted py-2 pe-2 border-t-2 border-default">
            Giornata
          </span>
          <span
            v-for="c in colonne"
            :key="c.chiave"
            class="text-end ps-2 py-2 border-t-2 border-default"
          >
            <template v-if="c.giornata !== null">
              <span class="block font-semibold text-highlighted">
                {{ formattaValore(Math.round(c.giornata)) }}
              </span>
              <span
                v-if="fabbisogno"
                class="block text-xs font-medium"
                :class="Math.round(c.giornata) > fabbisogno ? 'text-oltre' : 'text-ok'"
              >
                {{ scartoFabbisogno(c.giornata, fabbisogno) }}
              </span>
            </template>
          </span>

          <span />
          <div v-for="c in colonne" :key="c.chiave" class="ps-2 pt-2">
            <UButton
              v-if="c.piatto"
              size="xs"
              variant="subtle"
              block
              :loading="inCorso"
              @click="usa(c.piatto)"
            >
              Usa questo
            </UButton>
          </div>
        </template>
      </div>
      <p v-if="conPasto && fabbisogno" class="text-xs text-muted mt-3">
        Giornata: le kcal del giorno con quel pasto, su un fabbisogno di
        {{ formattaValore(fabbisogno) }}.
      </p>
    </UCard>

    <div v-if="status === 'pending' && !colonne.length" class="space-y-3">
      <USkeleton class="h-40 w-full rounded-lg" />
    </div>

    <UButton
      v-if="ids.length < massimo"
      icon="i-lucide-plus"
      variant="outline"
      block
      @click="scelta = true"
    >
      {{ ids.length ? "Aggiungi un piatto" : "Scegli un piatto da confrontare" }}
    </UButton>
    <p v-else class="text-xs text-muted text-center">
      Al massimo {{ massimo }} piatti{{ conPasto ? " insieme al pasto di adesso" : "" }}.
    </p>

    <SceltaPastoPreferito v-model:open="scelta" :titolo="titoloScelta" @scelta="aggiungi" />
  </UContainer>
</template>
