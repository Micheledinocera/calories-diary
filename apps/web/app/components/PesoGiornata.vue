<script setup lang="ts">
import { pesoGiornoSchema } from "@calories-diary/shared";

/**
 * The weight of the day: one per day, in kg. Read-only it shows only when recorded; editable it
 * opens a modal to add, change or remove it.
 */
const props = defineProps<{ peso: number | null; modificabile: boolean; inCorso?: boolean }>();
const emit = defineEmits<{ salva: [kg: number]; elimina: [] }>();

const aperta = ref(false);
const kg = ref<number | undefined>();

function apri() {
  kg.value = props.peso ?? undefined;
  aperta.value = true;
}

const dati = computed(() => pesoGiornoSchema.safeParse({ kg: kg.value }));

function salva() {
  if (!dati.value.success) return;
  emit("salva", dati.value.data.kg);
  aperta.value = false;
}

function elimina() {
  emit("elimina");
  aperta.value = false;
}
</script>

<template>
  <UCard v-if="peso !== null || modificabile" :ui="{ body: 'p-3 sm:p-3' }">
    <div class="flex items-center gap-3">
      <UIcon name="i-lucide-scale" class="size-5 text-muted shrink-0" />
      <span class="flex-1 text-sm">
        <span class="text-muted">Peso</span>
        <span v-if="peso !== null" class="ml-2 font-semibold tabular-nums">
          {{ formattaPeso(peso) }}
        </span>
      </span>
      <UButton
        v-if="modificabile"
        :icon="peso === null ? 'i-lucide-plus' : 'i-lucide-pencil'"
        variant="soft"
        size="sm"
        :disabled="inCorso"
        @click="apri"
      >
        {{ peso === null ? "Aggiungi" : "Modifica" }}
      </UButton>
    </div>

    <UModal v-model:open="aperta" :title="peso === null ? 'Aggiungi il peso' : 'Modifica il peso'">
      <template #body>
        <form class="space-y-4" @submit.prevent="salva">
          <UFormField label="Peso (kg)" help="Tra 20 e 400 kg, con un decimale.">
            <InputDecimale
              v-model="kg"
              :decimali="1"
              :min="20"
              :max="400"
              :passo="0.1"
              placeholder="Es. 72,5"
              class="w-full"
              autofocus
            />
          </UFormField>
          <UButton
            type="submit"
            icon="i-lucide-check"
            size="lg"
            block
            :loading="inCorso"
            :disabled="!dati.success"
          >
            Salva
          </UButton>
          <UButton
            v-if="peso !== null"
            icon="i-lucide-trash-2"
            color="error"
            variant="ghost"
            size="lg"
            block
            :disabled="inCorso"
            @click="elimina"
          >
            Elimina il peso
          </UButton>
        </form>
      </template>
    </UModal>
  </UCard>
</template>
