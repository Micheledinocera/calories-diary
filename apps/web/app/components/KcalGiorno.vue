<script setup lang="ts">
import type { StatoGiornata } from "~/utils/diario";

/**
 * The kcal of a day in a row with its state dot: the calendar and the shared page show both the
 * number and how the day went. Without a state (no need) only the number. The calendar adds the
 * weight of the day after the kcal ("1780 · 89kg"), under it on narrow screens where the calendar
 * cells are too small; a day with only the weight shows just that.
 */
withDefaults(
  defineProps<{
    kcal: number;
    stato: StatoGiornata | null;
    peso?: number | null;
  }>(),
  { peso: null },
);
</script>

<template>
  <span
    class="inline-flex flex-col sm:flex-row items-center gap-0.5 sm:gap-1 text-[11px] leading-none tabular-nums text-muted"
  >
    <span v-if="kcal > 0" class="inline-flex items-center gap-1">
      <span v-if="stato" class="size-1.5 shrink-0 rounded-full" :class="pallini[stato.tipo]" />
      {{ formattaValore(Math.round(kcal)) }}
    </span>
    <span v-if="kcal > 0 && peso !== null" class="hidden sm:inline" aria-hidden="true">·</span>
    <span v-if="peso !== null">{{ formattaValore(peso) }}kg</span>
  </span>
</template>
