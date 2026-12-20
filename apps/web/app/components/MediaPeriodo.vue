<script setup lang="ts">
import type { MediaKcal } from "~/utils/diario";

/**
 * Average kcal per day of a period against the need: in the calendar, for the chosen period, and
 * in the shared page, for the shared days. The average counts only the days with entries
 * (mediaKcal), so the line under it says on how many days it is based.
 */
const props = defineProps<{
  media: MediaKcal | null;
  /** Days in the period, recorded or not. */
  giorniPeriodo: number;
  fabbisogno: number | null;
}>();

const oltre = computed(
  () => !!props.media && !!props.fabbisogno && Math.round(props.media.media) > props.fabbisogno,
);
</script>

<template>
  <div class="space-y-1">
    <p class="text-[13px] text-muted">Media giornaliera</p>
    <p v-if="!media" class="text-sm text-muted">Nessun alimento registrato nel periodo.</p>
    <template v-else>
      <p class="tabular-nums">
        <span class="text-2xl font-bold text-highlighted">
          {{ formattaValore(Math.round(media.media)) }}
        </span>
        <span class="text-sm text-muted">
          {{ fabbisogno ? `kcal su ${formattaValore(fabbisogno)}` : "kcal" }}
        </span>
        <span
          v-if="fabbisogno"
          class="ml-1 text-sm font-medium"
          :class="oltre ? 'text-oltre' : 'text-ok'"
        >
          ({{ scartoConPercentuale(media.media, fabbisogno) }})
        </span>
      </p>
      <p class="text-xs text-muted">
        {{ media.giorni }} {{ media.giorni === 1 ? "giorno registrato" : "giorni registrati" }} su
        {{ giorniPeriodo }}: i giorni senza alimenti non contano.
      </p>
    </template>
  </div>
</template>
