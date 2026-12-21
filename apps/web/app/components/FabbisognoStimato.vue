<script setup lang="ts">
import type { Obiettivi } from "@calories-diary/shared";

/**
 * The need estimated by the API from weights and diary, with its margin coloured by how reliable it
 * is (affidabilitaStima), the period it comes from and a button to set it as the need: under the
 * calendar and in "Obiettivi". Discreet: without enough data it shows nothing. Saving updates the
 * shared "obiettivi" data, so the page around it updates too.
 */
const diario = useDiario();
const toast = useToast();

const { data: stima } = useAsyncData("stima-fabbisogno", () => diario.stimaFabbisogno());
const { data: obiettivi } = useNuxtData<Obiettivi>("obiettivi");

const affidabilita = computed(() => stima.value && affidabilitaStima(stima.value.margine));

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
          {{ formattaValore(stima.kcal) }} kcal
        </span>
        <span
          v-if="affidabilita"
          class="text-xs font-medium tabular-nums"
          :class="affidabilita.classe"
        >
          ± {{ formattaValore(stima.margine) }} · {{ affidabilita.etichetta }}
        </span>
      </p>
      <p class="text-xs text-muted">
        Stimato {{ periodoStima(stima.da, stima.a) }}, su {{ stima.giorniRegistrati }} giorni
        registrati e {{ stima.pesate }} pesate.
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
