<script setup lang="ts">
import { CalendarDate, type DateValue } from "@internationalized/date";

const diario = useDiario();
const { data: obiettivi } = useAsyncData("obiettivi", () => diario.obiettivi());

const [a, m, g] = giornoLocale().split("-").map(Number) as [number, number, number];
const oggi = new CalendarDate(a, m, g);
// The month shown: the totals of its days are loaded when it changes.
const mese = shallowRef<DateValue>(oggi);

// A week before and two after the month: the calendar also shows the adjacent weeks.
const intervallo = computed(() => {
  const inizio = new CalendarDate(mese.value.year, mese.value.month, 1);
  return {
    da: inizio.subtract({ days: 7 }).toString(),
    a: inizio.add({ months: 1, days: 14 }).toString(),
  };
});

const { data: riepiloghi, error } = useAsyncData(
  () => `riepiloghi-${intervallo.value.da}`,
  () => diario.riepiloghi(intervallo.value.da, intervallo.value.a),
);

const riepiloghiPerGiorno = computed(
  () => new Map((riepiloghi.value ?? []).map((r) => [r.giorno, r])),
);

// Under each day with entries: its kcal and, with a need, the dot of how it went (statoGiornata);
// then the weight, if recorded. A day with only the weight shows just that.
function riepilogo(giorno: string) {
  const r = riepiloghiPerGiorno.value.get(giorno);
  const conKcal = !!r && r.totali.kcal > 0;
  if (!r || (!conKcal && r.peso === null)) return null;
  return {
    kcal: r.totali.kcal,
    stato: conKcal && obiettivi.value ? statoGiornata(r.totali, obiettivi.value) : null,
    peso: r.peso,
  };
}

function etichetta(giorno: DateValue) {
  const r = riepilogo(giorno.toString());
  if (!r) return undefined;
  const parti = [String(giorno.day)];
  if (r.kcal > 0) parti.push(`${formattaValore(Math.round(r.kcal))} kcal`);
  if (r.stato) parti.push(descrizioniStato[r.stato.tipo]);
  if (r.peso !== null) parti.push(formattaPeso(r.peso));
  return parti.join(", ");
}

// "Media" mode: the calendar selects a period instead of opening a day, and shows its average.
const inMedia = ref(false);
const periodo = shallowRef<{ start: DateValue | undefined; end: DateValue | undefined }>({
  start: undefined,
  end: undefined,
});

function cambiaModo() {
  inMedia.value = !inMedia.value;
  periodo.value = { start: undefined, end: undefined };
}

const giorniPeriodo = computed(() => {
  const { start, end } = periodo.value;
  return start && end ? end.compare(start) + 1 : 0;
});

// The period can span several months: its totals come from the API, not from the loaded month.
const {
  data: riepiloghiPeriodo,
  status: statoPeriodo,
  error: erroreMedia,
} = useAsyncData(
  () => `media-${periodo.value.start}-${periodo.value.end}`,
  () => {
    const { start, end } = periodo.value;
    if (!start || !end) return Promise.resolve(null);
    return diario.riepiloghi(start.toString(), end.toString());
  },
  { watch: [periodo] },
);

const media = computed(() => mediaKcal((riepiloghiPeriodo.value ?? []).map((r) => r.totali)));

function seleziona(valore: unknown) {
  if (inMedia.value) {
    periodo.value = valore as typeof periodo.value;
    return;
  }
  apri(valore as DateValue | undefined);
}

function apri(giorno: DateValue | undefined) {
  if (!giorno) return;
  const testo = giorno.toString();
  navigateTo(testo === giornoLocale() ? "/" : `/diario/${testo}`);
}

const errore = computed(() => {
  const e = error.value ?? erroreMedia.value;
  return e ? normalizzaErrore(e) : null;
});
</script>

<template>
  <UContainer class="py-6 max-w-xl space-y-4">
    <div class="flex items-center justify-between gap-2">
      <h1 class="text-2xl font-bold text-highlighted">Calendario</h1>
      <div class="flex gap-2">
        <UButton
          icon="i-lucide-sigma"
          :variant="inMedia ? 'solid' : 'soft'"
          :aria-pressed="inMedia"
          @click="cambiaModo"
        >
          Media
        </UButton>
        <UButton icon="i-lucide-share" variant="soft" to="/diario/export">Esporta</UButton>
      </div>
    </div>

    <UAlert
      v-if="errore"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :title="errore.messaggio"
    />

    <UCard :ui="{ body: 'sm:p-4' }">
      <UCalendar
        v-model:placeholder="mese"
        :model-value="inMedia ? periodo : undefined"
        :range="inMedia"
        :maximum-days="inMedia ? 366 : undefined"
        :year-controls="false"
        class="w-full"
        size="lg"
        :ui="{ headCell: 'text-muted text-xs font-semibold', gridRow: 'pb-6 sm:pb-3' }"
        @update:model-value="seleziona"
      >
        <template #day="{ day }">
          <span class="leading-tight tabular-nums" :aria-label="etichetta(day)">
            <span>{{ day.day }}</span>
            <KcalGiorno
              v-if="riepilogo(day.toString())"
              v-bind="riepilogo(day.toString())!"
              class="absolute top-full left-1/2 -translate-x-1/2 mt-0.5 whitespace-nowrap"
            />
          </span>
        </template>
      </UCalendar>

      <div
        v-if="obiettivi?.fabbisogno"
        class="flex flex-wrap gap-x-4 gap-y-2 mt-3 text-[13px] text-muted"
      >
        <span
          v-for="(descrizione, tipo) in descrizioniStato"
          :key="tipo"
          class="inline-flex items-center gap-1.5"
        >
          <span class="size-2 rounded-full" :class="pallini[tipo]" />
          <span class="first-letter:uppercase">{{ descrizione }}</span>
        </span>
      </div>

      <FabbisognoStimato class="mt-3 pt-3 border-t border-default" />
    </UCard>

    <UCard v-if="inMedia" :ui="{ body: 'sm:p-4' }">
      <p v-if="!giorniPeriodo" class="text-sm text-muted">
        Tocca il primo e l'ultimo giorno del periodo per vederne la media.
      </p>
      <USkeleton v-else-if="statoPeriodo === 'pending'" class="h-16 w-full" />
      <div v-else-if="!erroreMedia" class="space-y-1">
        <p class="text-sm font-medium text-highlighted">
          {{ periodoCondiviso(periodo.start!.toString(), periodo.end!.toString()) }}
        </p>
        <MediaPeriodo
          :media="media"
          :giorni-periodo="giorniPeriodo"
          :fabbisogno="obiettivi?.fabbisogno ?? null"
        />
      </div>
    </UCard>

    <p v-else class="text-sm text-muted">
      Tocca un giorno per vederlo.
      <NuxtLink v-if="!obiettivi?.fabbisogno" to="/obiettivi" class="text-primary font-medium">
        Imposta il fabbisogno per vedere com'è andata ogni giornata.
      </NuxtLink>
    </p>
  </UContainer>
</template>
