<script setup lang="ts">
import type { OrdineElenco } from "@calories-diary/shared";

const aperto = defineModel<boolean>("open", { required: true });
// The title names the meal of the diary; the comparison gives its own.
const props = defineProps<{ nomePasto?: string; titolo?: string }>();
const emit = defineEmits<{ scelta: [id: string] }>();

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

const autore = ref<"miei" | "tutti">("miei");
const tag = ref<string[]>([]);
// The orders of the Piatti screen, "Più usati" at every opening.
const ordine = ref<OrdineElenco>("uso");

// One instance per meal: a key of its own, and nothing loaded until it is opened.
const { data, status, error, refresh } = useAsyncData(
  `scelta-preferito-${useId()}`,
  async () =>
    (
      await elenca({
        q: testo.value.trim() || undefined,
        autore: autore.value,
        ordine: ordine.value,
        tag: tag.value,
      })
    ).elementi,
  { watch: [testo, autore, ordine, tag], immediate: false },
);

watch(aperto, (a) => {
  if (!a) return;
  cerca.value = "";
  testo.value = "";
  tag.value = [];
  ordine.value = "uso";
  refresh();
});

function scegli(id: string) {
  emit("scelta", id);
  aperto.value = false;
}

const errore = computed(() => (error.value ? normalizzaErrore(error.value) : null));
</script>

<template>
  <UDrawer
    v-model:open="aperto"
    :title="props.titolo ?? `Pasto preferito in ${props.nomePasto}`"
    :ui="{
      content: 'h-[90dvh] sm:max-w-xl sm:mx-auto sm:w-full',
      container: 'flex-1 min-h-0',
      body: 'flex flex-col gap-3 min-h-0',
    }"
  >
    <template #body>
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
      <div v-else class="divide-y divide-default flex-1 min-h-0 overflow-y-auto">
        <PastoPreferitoRiga v-for="p in data ?? []" :key="p.id" :pasto="p" @click="scegli(p.id)" />
        <p v-if="status === 'success' && !data?.length" class="text-sm text-muted py-3">
          Nessun pasto preferito trovato.
        </p>
      </div>
    </template>
  </UDrawer>
</template>
