<script setup lang="ts">
import type { NuovaVoce, Pasto, Valori, Voce } from "@calories-diary/shared";

const props = defineProps<{
  /** The day of the meal: the comparison with the favorite meals opens on it. */
  giorno: string;
  pasto: Pasto;
  /** Same view for any day: read-only until "Modifica" (always editable today). */
  modificabile: boolean;
  inCorso?: boolean;
  /** The meal that weighed most in a day over the need. */
  piuPesante?: boolean;
  /** Day totals and need: the food picker shows how the day changes before adding. */
  totaliGiorno: Valori;
  fabbisogno: number | null;
}>();

const emit = defineEmits<{
  aggiungi: [voci: NuovaVoce[]];
  aggiungiPreferito: [id: string];
  salvaPreferito: [nome: string];
  togliPreferito: [];
  modificaVoce: [id: string, quantita: number];
  eliminaVoce: [id: string];
  /** Removes every entry; the meal stays in the day. */
  svuota: [];
  elimina: [];
}>();

const scelta = ref(false);
const sceltaPreferito = ref(false);
const salvaPreferito = ref(false);
const conferma = useConferma();

/** The star: saves the meal; on, it deletes the user's own favorite (after asking) or unlinks. */
async function tocca() {
  const { preferito } = props.pasto;
  if (!preferito) salvaPreferito.value = true;
  else if (!preferito.mio) emit("togliPreferito");
  else if (
    await conferma({
      titolo: "Togliere dai pasti preferiti?",
      descrizione: `"${preferito.nome}" viene eliminato per tutti. Il diario non cambia.`,
    })
  )
    emit("togliPreferito");
}

// Quantity of an entry, edited in a modal.
const inModifica = ref<Voce | null>(null);
const quantita = ref<number | undefined>();
const modificaAperta = computed({
  get: () => inModifica.value !== null,
  set: (aperta) => {
    if (!aperta) inModifica.value = null;
  },
});

function apri(voce: Voce) {
  if (!props.modificabile) return;
  inModifica.value = voce;
  quantita.value = voce.quantita;
}

function salvaQuantita() {
  if (!inModifica.value || !quantita.value || quantita.value <= 0) return;
  emit("modificaVoce", inModifica.value.id, quantita.value);
  inModifica.value = null;
}

function eliminaVoce() {
  if (!inModifica.value) return;
  emit("eliminaVoce", inModifica.value.id);
  inModifica.value = null;
}

const accettaSuggerite = () =>
  emit(
    "aggiungi",
    props.pasto.suggerite.map((v) => ({ alimento: v.alimento.id, quantita: v.quantita })),
  );

const coloriMacro = {
  carboidrati: "bg-carboidrati",
  proteine: "bg-proteine",
  grassi: "bg-grassi",
} as const;

const kcalSuggerite = computed(() => props.pasto.suggerite.reduce((t, v) => t + v.valori.kcal, 0));
const spuntino = computed(() => props.pasto.tipo === "spuntino");

// The meal against favorite meals, to see how the day would end and swap it ("Usa questo").
const confronto = computed(() => ({
  path: "/pasti-preferiti/confronto",
  query: { giorno: props.giorno, tipo: props.pasto.tipo, pasto: props.pasto.id ?? undefined },
}));
</script>

<template>
  <UCard class="scroll-mt-4" :ui="{ header: 'py-3 sm:px-4', body: 'py-2 sm:py-2 sm:px-4' }">
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon
          v-if="spuntino && modificabile"
          name="i-lucide-grip-vertical"
          class="maniglia text-muted cursor-grab touch-none size-5"
          aria-label="Trascina per spostare"
        />
        <h2 class="font-semibold flex-1 min-w-0 truncate text-highlighted">
          {{ nomiPasti[pasto.tipo] }}
        </h2>
        <span
          v-if="piuPesante"
          class="inline-flex items-center gap-1 rounded-full bg-oltre-tenue px-2 text-xs leading-5 font-semibold text-error"
        >
          <UIcon name="i-lucide-flame" class="size-3.5" />
          Più pesante
        </span>
        <span
          class="text-[15px] font-semibold tabular-nums"
          :class="piuPesante ? 'text-error' : 'text-highlighted'"
        >
          {{ formattaValore(Math.round(pasto.totali.kcal)) }} kcal
        </span>
        <UButton
          v-if="modificabile && pasto.voci.length"
          icon="i-lucide-brush-cleaning"
          variant="ghost"
          color="neutral"
          size="sm"
          :aria-label="`Svuota ${nomiPasti[pasto.tipo].toLowerCase()}`"
          :disabled="inCorso"
          @click="emit('svuota')"
        />
        <UButton
          v-if="modificabile && pasto.voci.length"
          variant="ghost"
          :color="pasto.preferito ? 'primary' : 'neutral'"
          size="sm"
          :aria-label="
            pasto.preferito
              ? `Nei pasti preferiti come ${pasto.preferito.nome}: togli`
              : 'Salva tra i pasti preferiti'
          "
          :aria-pressed="!!pasto.preferito"
          :disabled="inCorso"
          @click="tocca"
        >
          <StellaPreferito :piena="!!pasto.preferito" />
        </UButton>
        <span
          v-else-if="pasto.preferito"
          class="text-primary"
          role="img"
          :aria-label="`Nei pasti preferiti come ${pasto.preferito.nome}`"
          :title="pasto.preferito.nome"
        >
          <StellaPreferito piena />
        </span>
        <UButton
          v-if="spuntino && modificabile"
          icon="i-lucide-trash-2"
          variant="ghost"
          color="neutral"
          size="sm"
          aria-label="Elimina lo spuntino"
          :disabled="inCorso"
          @click="emit('elimina')"
        />
      </div>
      <p
        v-if="pasto.voci.length"
        class="flex flex-wrap gap-x-3 mt-0.5 text-xs text-muted tabular-nums"
        :class="spuntino && modificabile && 'ps-7'"
      >
        <span v-for="m in macro" :key="m.chiave" class="inline-flex items-center gap-1">
          <span class="size-1.5 rounded-full" :class="coloriMacro[m.chiave]" />
          <span class="sr-only">{{ m.etichetta }}</span>
          <span aria-hidden="true">{{ m.sigla }}</span>
          {{ formattaValore(pasto.totali[m.chiave]) }} g
        </span>
      </p>
    </template>

    <div class="divide-y divide-default">
      <button
        v-for="voce in pasto.voci"
        :key="voce.id"
        type="button"
        class="w-full flex items-center justify-between gap-3 py-2 text-start"
        :class="modificabile ? 'hover:bg-elevated/50 cursor-pointer' : 'cursor-default'"
        :disabled="!modificabile"
        @click="apri(voce)"
      >
        <span class="min-w-0">
          <span class="block truncate">
            {{ voce.alimento.nome }}
            <UIcon
              v-if="voce.alimento.archiviato"
              name="i-lucide-archive"
              class="text-muted align-middle"
              aria-label="Alimento archiviato"
            />
          </span>
          <span class="block text-sm text-muted">
            {{ formattaValore(voce.quantita) }} {{ voce.alimento.unitaBase }} · C
            {{ formattaValore(voce.valori.carboidrati) }} · P
            {{ formattaValore(voce.valori.proteine) }} · G
            {{ formattaValore(voce.valori.grassi) }}
          </span>
        </span>
        <span class="text-sm shrink-0"
          >{{ formattaValore(Math.round(voce.valori.kcal)) }} kcal</span
        >
      </button>
    </div>

    <p
      v-if="!pasto.voci.length && !(modificabile && pasto.suggerite.length)"
      class="text-sm text-muted py-1"
    >
      Nessun alimento.
    </p>

    <div
      v-if="modificabile && !pasto.voci.length && pasto.suggerite.length"
      class="rounded-md bg-elevated/50 p-3 my-1 space-y-2"
    >
      <p class="text-sm">
        <span class="font-medium">Come ieri:</span>
        {{ pasto.suggerite.map((v) => v.alimento.nome).join(", ") }}
        <span class="text-muted">({{ formattaValore(Math.round(kcalSuggerite)) }} kcal)</span>
      </p>
      <UButton
        size="sm"
        variant="subtle"
        icon="i-lucide-copy-plus"
        :disabled="inCorso"
        @click="accettaSuggerite"
      >
        Aggiungi gli stessi alimenti
      </UButton>
    </div>

    <div v-if="modificabile" class="flex flex-wrap items-center gap-1 mt-1">
      <UButton
        icon="i-lucide-plus"
        variant="ghost"
        size="sm"
        :disabled="inCorso"
        @click="scelta = true"
      >
        Aggiungi alimento
      </UButton>
      <UButton
        v-if="!pasto.voci.length"
        icon="i-lucide-star"
        variant="ghost"
        size="sm"
        :disabled="inCorso"
        @click="sceltaPreferito = true"
      >
        Aggiungi preferito
      </UButton>
      <UButton
        icon="i-lucide-columns-3"
        variant="ghost"
        size="sm"
        :to="confronto"
        :disabled="inCorso"
      >
        Confronta
      </UButton>
    </div>

    <SceltaAlimento
      v-model:open="scelta"
      :nome-pasto="nomiPasti[pasto.tipo]"
      :totali-giorno="totaliGiorno"
      :fabbisogno="fabbisogno"
      @scelta="(voce) => emit('aggiungi', [voce])"
    />
    <SceltaPastoPreferito
      v-model:open="sceltaPreferito"
      :nome-pasto="nomiPasti[pasto.tipo]"
      @scelta="emit('aggiungiPreferito', $event)"
    />
    <ModaleSalvaPreferito
      v-model:open="salvaPreferito"
      :pasto="pasto"
      @salva="emit('salvaPreferito', $event)"
    />

    <UModal v-model:open="modificaAperta" :title="inModifica?.alimento.nome">
      <template #body>
        <form v-if="inModifica" class="space-y-4" @submit.prevent="salvaQuantita">
          <UFormField :label="`Quantità (${inModifica.alimento.unitaBase})`">
            <InputDecimale v-model="quantita" :passo="10" class="w-full" autofocus />
          </UFormField>
          <div class="flex gap-2">
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="subtle"
              class="flex-1 justify-center"
              @click="eliminaVoce"
            >
              Rimuovi
            </UButton>
            <UButton
              type="submit"
              icon="i-lucide-check"
              class="flex-1 justify-center"
              :disabled="!quantita"
            >
              Salva
            </UButton>
          </div>
        </form>
      </template>
    </UModal>
  </UCard>
</template>
