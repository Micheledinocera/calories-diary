<script setup lang="ts">
import type { OrdineElenco } from "@calories-diary/shared";

const { elenca } = usePastiPreferiti();

const cerca = ref("");
// Search sent 300 ms after the last keystroke.
const testo = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;
watch(cerca, (valore) => {
  clearTimeout(timer);
  timer = setTimeout(() => (testo.value = valore), 300);
});
onBeforeUnmount(() => clearTimeout(timer));

// Every user's meals are here: the screen opens on the user's own.
const autore = ref<"miei" | "tutti">("miei");
const ordine = ref<OrdineElenco>("uso");
const tag = ref<string[]>([]);

const { elementi, totale, caricata, pagina, perPagina, desktop, status, error, refresh } =
  useListaPaginata(
    "pasti-preferiti",
    (paginazione) =>
      elenca({
        q: testo.value.trim() || undefined,
        autore: autore.value,
        ordine: ordine.value,
        tag: tag.value,
        ...paginazione,
      }),
    [testo, autore, ordine, tag],
  );

const errore = computed(() => (error.value ? normalizzaErrore(error.value) : null));

// "Confronta": the list becomes a selection of 2 to MAX_PIATTI meals, compared side by side.
const selezione = ref(false);
const scelti = ref<string[]>([]);
function cambiaSelezione() {
  selezione.value = !selezione.value;
  scelti.value = [];
}
function spunta(id: string) {
  if (scelti.value.includes(id)) scelti.value = scelti.value.filter((s) => s !== id);
  else if (scelti.value.length < MAX_PIATTI) scelti.value = [...scelti.value, id];
}
const confronto = computed(() => ({
  path: "/pasti-preferiti/confronto",
  query: { piatti: scelti.value.join(",") },
}));
</script>

<template>
  <UContainer class="py-6 max-w-xl space-y-3">
    <div class="flex items-center justify-between gap-2">
      <h1 class="text-2xl font-bold text-highlighted">Pasti preferiti</h1>
      <div class="flex items-center gap-2">
        <UButton
          :icon="selezione ? 'i-lucide-x' : 'i-lucide-columns-3'"
          variant="outline"
          :aria-pressed="selezione"
          @click="cambiaSelezione"
        >
          {{ selezione ? "Annulla" : "Confronta" }}
        </UButton>
        <UButton v-if="!selezione" icon="i-lucide-plus" to="/pasti-preferiti/nuovo">Nuovo</UButton>
      </div>
    </div>
    <p v-if="selezione" class="text-sm text-muted">
      Scegli da 2 a {{ MAX_PIATTI }} piatti da confrontare.
    </p>

    <UInput
      v-model="cerca"
      icon="i-lucide-search"
      placeholder="Cerca per nome"
      size="xl"
      class="w-full"
      :loading="status === 'pending'"
    />

    <div class="flex flex-wrap items-center justify-between gap-2">
      <FiltroPastiPreferiti v-model="autore" />
      <SelettoreOrdine v-model="ordine" :opzioni="ordinamentiElenco" />
    </div>
    <FiltroTag v-model="tag" />

    <UAlert
      v-if="errore"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :title="errore.messaggio"
      :actions="[{ label: 'Riprova', onClick: () => refresh() }]"
    />

    <div v-else-if="status === 'pending' && !elementi.length" class="space-y-3">
      <USkeleton v-for="i in 4" :key="i" class="h-14 w-full rounded-lg" />
    </div>

    <template v-else-if="elementi.length">
      <UCard :ui="{ body: 'py-0 sm:py-0 sm:px-4' }">
        <div class="divide-y divide-default">
          <template v-if="selezione">
            <div
              v-for="p in elementi"
              :key="p.id"
              class="flex items-center gap-3"
              :class="!scelti.includes(p.id) && scelti.length >= MAX_PIATTI && 'opacity-50'"
            >
              <UCheckbox
                :model-value="scelti.includes(p.id)"
                :disabled="!scelti.includes(p.id) && scelti.length >= MAX_PIATTI"
                :aria-label="`Confronta ${p.nome}`"
                @update:model-value="spunta(p.id)"
              />
              <PastoPreferitoRiga :pasto="p" class="flex-1 min-w-0" @click="spunta(p.id)" />
            </div>
          </template>
          <template v-else>
            <PastoPreferitoRiga
              v-for="p in elementi"
              :key="p.id"
              :pasto="p"
              :to="`/pasti-preferiti/${p.id}`"
            />
          </template>
        </div>
      </UCard>
      <PaginazioneLista
        v-model:pagina="pagina"
        :caricata="caricata"
        :totale="totale"
        :per-pagina="perPagina"
        :desktop="desktop"
        :in-corso="status === 'pending'"
      />
    </template>

    <UEmpty
      v-else
      icon="i-lucide-star"
      :title="cerca || tag.length ? 'Nessun pasto trovato' : 'Ancora nessun pasto preferito'"
      description="Salvane uno dal diario con la stella, o crealo qui."
      :actions="[{ label: 'Nuovo pasto', icon: 'i-lucide-plus', to: '/pasti-preferiti/nuovo' }]"
    />
    <!-- Above the phone's bottom bar, while choosing. -->
    <div
      v-if="selezione"
      class="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] sm:bottom-4 z-30"
    >
      <UButton
        size="xl"
        block
        icon="i-lucide-columns-3"
        :to="scelti.length >= 2 ? confronto : undefined"
        :disabled="scelti.length < 2"
        class="shadow-card"
      >
        {{ scelti.length >= 2 ? `Confronta ${scelti.length} piatti` : "Scegline almeno 2" }}
      </UButton>
    </div>
  </UContainer>
</template>
