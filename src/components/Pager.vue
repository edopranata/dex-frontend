<script setup lang="ts">
/** Previous / next buttons with "11–20 dari 45" for a list split by usePaged; hidden when everything fits one page. */
defineProps<{ pages: number; from: number; to: number; total: number }>()
const page = defineModel<number>({ required: true })
</script>

<template>
  <div v-if="pages > 1" class="flex items-center justify-end gap-2 px-4 py-2 text-xs text-muted">
    <span class="num mr-auto">{{ from }}–{{ to }} dari {{ total }}</span>
    <button class="rounded bg-panel-2 px-2 py-1 disabled:opacity-30" :disabled="page <= 1" aria-label="Halaman sebelumnya" @click="page--">‹</button>
    <span class="num">{{ page }} / {{ pages }}</span>
    <button class="rounded bg-panel-2 px-2 py-1 disabled:opacity-30" :disabled="page >= pages" aria-label="Halaman berikutnya" @click="page++">›</button>
  </div>
</template>
