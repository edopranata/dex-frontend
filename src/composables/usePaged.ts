import { computed, ref, watch, type Ref } from 'vue'

/**
 * Splits a list into pages of `size` rows on the client (owner, 7 Dec 2026: 10 per page). The page stays where it is
 * when the list refreshes, and steps back when the list gets shorter than the page it was on.
 */
export function usePaged<T>(list: Ref<T[]>, size = 10) {
  const page = ref(1)
  const pages = computed(() => Math.max(1, Math.ceil(list.value.length / size)))
  watch(pages, (count) => {
    if (page.value > count) page.value = count
  })
  const rows = computed(() => list.value.slice((page.value - 1) * size, page.value * size))
  const from = computed(() => (list.value.length ? (page.value - 1) * size + 1 : 0))
  const to = computed(() => Math.min(page.value * size, list.value.length))
  const total = computed(() => list.value.length)

  return { page, pages, rows, from, to, total }
}
