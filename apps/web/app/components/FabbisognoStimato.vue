<script setup lang="ts">
import type { Obiettivi } from "@calories-diary/shared";

/**
 * The need estimated by the API from weights and diary, as an interval with its middle, the period
 * it comes from and a button to set the middle as the need: under the calendar and in "Obiettivi".
 * Discreet: without enough data, or with a too wide interval, it shows nothing. Saving updates the shared "obiettivi" data, so the page around it updates too.
 */
const diario = useDiario();
const toast = useToast();

const { data: stima } = useAsyncData("stima-fabbisogno", () => diario.stimaFabbisogno());
const { data: obiettivi } = useNuxtData<Obiettivi>("obiettivi");

const giaImpostato = computed(
  () => !!stima.value && obiettivi.value?.fabbisogno === stima.value.kcal,
);

const inCorso = ref(false);
async function imposta() {
  if (!stima.value || !obiettivi.value) return;
  inCorso.value = true;
  try {
    obiettivi.value = await diario.salvaObiettivi({
      ...obiettivi.value,
      fabbisogno: stima.value.kcal,
    });
    toast.add({ title: "Fabbisogno impostato", color: "success", icon: "i-lucide-check" });
  } catch (err) {
    const errore = err as ErroreNormalizzato;
    toast.add({ title: errore.messaggio, color: "error", icon: "i-lucide-circle-alert" });
  } finally {
    inCorso.value = false;
  }
}
</script>

<template>
  <div v-if="stima" class="flex items-center justify-between gap-3">
    <div class="min-w-0">
      <p class="text-sm">
        <span class="text-muted">Fabbisogno stimato </span>
        <span class="font-semibold text-highlighted tabular-nums">
          {{ formattaValore(stima.minimo) }}–{{ formattaValore(stima.massimo) }} kcal
        </span>
      </p>
      <p class="text-xs text-muted">
        Circa {{ formattaValore(stima.kcal) }} kcal, stimato {{ periodoStima(stima.da, stima.a) }},
        su {{ stima.giorniRegistrati }} giorni registrati e {{ stima.pesate }} pesate.
      </p>
    </div>
    <UBadge
      v-if="giaImpostato"
      color="success"
      variant="soft"
      icon="i-lucide-check"
      class="shrink-0 rounded-full"
    >
      Impostato
    </UBadge>
    <UButton
      v-else
      size="sm"
      variant="soft"
      class="shrink-0"
      :loading="inCorso"
      :disabled="!obiettivi"
      @click="imposta"
    >
      Imposta
    </UButton>
  </div>
</template>
