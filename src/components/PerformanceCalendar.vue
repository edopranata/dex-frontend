<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Skeleton from '@/components/Skeleton.vue'
import { api } from '@/lib/api'
import { changeClass, pct, usd } from '@/lib/format'

/**
 * Trading performance calendar of one DEX account (owner, 7 Dec 2026, as in FutureSim): realized USD per WIB day of a
 * month, a weekly column, the month's total split into profit and loss, and a short summary. A position counts on the
 * day it closed. Five cards and every day show the net result, the realized price move and the costs (fees, spread and
 * funding), which add up: net = price move - costs (owner, 7 Dec). Phones show the net in the cell; a tap shows the rest.
 */
const props = defineProps<{ accountKey: string }>()

interface Day { date: string; weekday: number; pnl: number; gross: number; costs: number; pct: number | null; positions: number; future: boolean; before_start: boolean }
interface Week { from: string; to: string; pnl: number; gross: number; costs: number; pct: number | null; positions: number }
interface Calendar {
  month: string; first_month: string; current_month: string; today: string; total: number; total_pct: number | null; start_equity: number
  gross: number; costs: number; profit: number; profit_positions: number; loss: number; loss_positions: number; days: Day[]; weeks: Week[]
  summary: { positions: number; wins: number; losses: number; win_rate: number | null; best: { symbol: string; pnl: number } | null
    worst: { symbol: string; pnl: number } | null; days_up: number; days_down: number }
}

const month = ref<string | null>(null)
const data = ref<Calendar | null>(null)
const loading = ref(true)

async function load() {
  loading.value = true
  try {
    data.value = (await api.get(`/reports/account-pages/${props.accountKey}/calendar`, { params: month.value ? { month: month.value } : {} })).data
  } finally {
    loading.value = false
  }
}
watch([() => props.accountKey, month], load, { immediate: true })

/** The day or week tapped on a phone, shown in full under the grid. */
const picked = ref<{ title: string; row: Day | Week } | null>(null)
watch(month, () => (picked.value = null))
function pick(title: string, row: Day | Week) {
  picked.value = picked.value?.title === title ? null : { title, row }
}
const dayTitle = (date: string) => `${Number(date.slice(8))} ${label.value}`

const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const label = computed(() => (data.value ? `${monthNames[Number(data.value.month.slice(5)) - 1]} ${data.value.month.slice(0, 4)}` : ''))
function shift(by: number) {
  if (!data.value) return
  const [y, m] = data.value.month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + by, 1))
  month.value = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}
const canBack = computed(() => !!data.value && data.value.month > data.value.first_month)
const canForward = computed(() => !!data.value && data.value.month < data.value.current_month)

/** Rows of seven days (Monday first), padded before the 1st and after the last day, each with its week. */
const rows = computed(() => {
  if (!data.value) return []
  const cells: (Day | null)[] = [...Array(data.value.days[0].weekday - 1).fill(null), ...data.value.days]
  while (cells.length % 7) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, i) => ({ days: cells.slice(i * 7, i * 7 + 7), week: data.value!.weeks[i] }))
})

/** Short signed USDT for a small cell: +12.34, +1.2K. */
function signed(value: number): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : ''
  const abs = Math.abs(value)
  const text = abs >= 10_000 ? `${(abs / 1000).toFixed(1)}K` : abs >= 100 ? abs.toFixed(0) : abs.toFixed(2)
  return `${sign}${text}`
}
/** Percent with three decimals when it is under 0.1%, so a small day does not show as 0.00%. */
function small(value: number): string {
  return pct(value, Math.abs(value) < 0.1 ? 3 : 2)
}
function tone(value: number, positions: number): string {
  if (!positions) return 'border-line bg-panel-2/40'
  return value > 0 ? 'border-up/40 bg-up/10' : value < 0 ? 'border-down/40 bg-down/10' : 'border-line bg-panel-2'
}
const weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
</script>

<template>
  <section class="card p-4">
    <div class="flex items-center gap-1">
      <h2 class="card-title mr-auto">Performa trading</h2>
      <button class="rounded bg-panel-2 px-2 py-1 text-xs disabled:opacity-30" :disabled="!canBack || loading" aria-label="Bulan sebelumnya" @click="shift(-1)">‹</button>
      <span class="min-w-28 text-center text-sm font-medium">{{ label || '…' }}</span>
      <button class="rounded bg-panel-2 px-2 py-1 text-xs disabled:opacity-30" :disabled="!canForward || loading" aria-label="Bulan berikutnya" @click="shift(1)">›</button>
    </div>

    <Skeleton v-if="!data" class="mt-4" :rows="6" />
    <div v-else :class="{ 'opacity-60': loading }">
      <div class="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-5 sm:gap-3">
        <div class="col-span-2 rounded-lg bg-panel-2 p-3 text-center lg:col-span-1">
          <div class="text-xs text-muted">Profit net</div>
          <div class="num mt-1 text-2xl font-semibold" :class="changeClass(data.total)">{{ usd(data.total) }}</div>
          <div class="num text-xs" :class="changeClass(data.total)">{{ data.total_pct === null ? '–' : pct(data.total_pct) }} dari ekuitas awal bulan {{ usd(data.start_equity) }}</div>
        </div>
        <div class="rounded-lg bg-panel-2 p-3 text-center">
          <div class="text-xs text-muted">Total hasil terealisasi</div>
          <div class="num mt-1 text-lg font-semibold" :class="changeClass(data.gross)">{{ usd(data.gross) }}</div>
          <div class="text-xs text-muted">gerak harga, {{ data.summary.positions }} posisi</div>
        </div>
        <div class="rounded-lg bg-panel-2 p-3 text-center">
          <div class="text-xs text-muted">Biaya terealisasi</div>
          <div class="num mt-1 text-lg font-semibold">{{ usd(data.costs) }}</div>
          <div class="text-xs text-muted">fee, gas, dampak harga</div>
        </div>
        <div class="rounded-lg bg-panel-2 p-3 text-center">
          <div class="text-xs text-muted">Untung terealisasi</div>
          <div class="num mt-1 text-lg font-semibold text-up">{{ usd(data.profit) }}</div>
          <div class="text-xs text-muted">{{ data.profit_positions }} posisi</div>
        </div>
        <div class="rounded-lg bg-panel-2 p-3 text-center">
          <div class="text-xs text-muted">Rugi terealisasi</div>
          <div class="num mt-1 text-lg font-semibold text-down">{{ usd(data.loss) }}</div>
          <div class="text-xs text-muted">{{ data.loss_positions }} posisi</div>
        </div>
      </div>

      <div class="mt-4">
        <div class="grid grid-cols-[repeat(7,minmax(0,1fr))_minmax(0,1.15fr)] gap-0.5 text-center sm:gap-1">
          <div v-for="w in weekdays" :key="w" class="pb-1 text-[10px] text-muted sm:text-[11px]">{{ w }}</div>
          <div class="pb-1 text-[10px] text-muted sm:text-[11px]">Pekan</div>
          <template v-for="(row, i) in rows" :key="i">
            <div v-for="(d, j) in row.days" :key="`${i}-${j}`" class="min-h-12 overflow-hidden rounded-md border px-0.5 py-1 text-left sm:min-h-14 sm:p-1"
              :class="d ? [tone(d.pnl, d.positions), d.date === data.today ? 'ring-1 ring-brand' : '', d.future || d.before_start ? 'opacity-40' : '', d.positions ? 'cursor-pointer sm:cursor-default' : '', picked?.title === dayTitle(d.date) ? 'ring-1 ring-brand sm:ring-0' : ''] : 'border-transparent'"
              :title="d && d.positions ? `${d.positions} posisi selesai` : undefined" @click="d && d.positions && pick(dayTitle(d.date), d)">
              <template v-if="d">
                <div class="text-[10px] text-muted">{{ Number(d.date.slice(8)) }}<span v-if="d.positions" class="hidden lg:inline"> · {{ d.positions }} posisi</span></div>
                <template v-if="d.positions">
                  <div class="num text-[10px] font-semibold tracking-tight sm:text-xs" :class="changeClass(d.pnl)"><span class="hidden font-normal text-muted lg:inline">Net </span>{{ signed(d.pnl) }}</div>
                  <div class="num hidden text-[10px] text-muted sm:block"><span class="hidden lg:inline">Real. </span>{{ signed(d.gross) }}</div>
                  <div class="num hidden text-[10px] text-muted sm:block"><span class="hidden lg:inline">Biaya </span>{{ signed(-d.costs) }}</div>
                  <div v-if="d.pct !== null" class="num hidden text-[10px] sm:block" :class="changeClass(d.pnl)">{{ small(d.pct) }}</div>
                </template>
              </template>
            </div>
            <div class="min-h-12 overflow-hidden rounded-md border px-0.5 py-1 text-left sm:min-h-14 sm:p-1"
              :class="row.week ? [tone(row.week.pnl, row.week.positions), row.week.positions ? 'cursor-pointer sm:cursor-default' : '', picked?.title === `Pekan ${i + 1}` ? 'ring-1 ring-brand sm:ring-0' : ''] : 'border-transparent'"
              @click="row.week && row.week.positions && pick(`Pekan ${i + 1}`, row.week)">
              <template v-if="row.week">
                <div class="text-[10px] text-muted"><span class="sm:hidden">P{{ i + 1 }}</span><span class="hidden sm:inline">Pekan {{ i + 1 }}</span><span v-if="row.week.positions" class="hidden lg:inline"> · {{ row.week.positions }} posisi</span></div>
                <template v-if="row.week.positions">
                  <div class="num text-[10px] font-semibold tracking-tight sm:text-xs" :class="changeClass(row.week.pnl)"><span class="hidden font-normal text-muted lg:inline">Net </span>{{ signed(row.week.pnl) }}</div>
                  <div class="num hidden text-[10px] text-muted sm:block"><span class="hidden lg:inline">Real. </span>{{ signed(row.week.gross) }}</div>
                  <div class="num hidden text-[10px] text-muted sm:block"><span class="hidden lg:inline">Biaya </span>{{ signed(-row.week.costs) }}</div>
                  <div v-if="row.week.pct !== null" class="num text-[9px] sm:text-[10px]" :class="changeClass(row.week.pnl)">{{ small(row.week.pct) }}</div>
                </template>
              </template>
            </div>
          </template>
        </div>
        <div v-if="picked" class="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 rounded-lg bg-panel-2 p-3 text-xs sm:hidden">
          <div class="col-span-2 font-medium">{{ picked.title }} · {{ picked.row.positions }} posisi</div>
          <div class="text-muted">Profit net</div><div class="num text-right font-semibold" :class="changeClass(picked.row.pnl)">{{ usd(picked.row.pnl) }}</div>
          <div class="text-muted">Realisasi (gerak harga)</div><div class="num text-right">{{ usd(picked.row.gross) }}</div>
          <div class="text-muted">Biaya</div><div class="num text-right">{{ usd(-picked.row.costs) }}</div>
          <div class="text-muted">Persen</div><div class="num text-right" :class="changeClass(picked.row.pnl)">{{ picked.row.pct === null ? '–' : small(picked.row.pct) }}</div>
        </div>
      </div>

      <div class="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs md:grid-cols-4">
        <div><div class="text-muted">Posisi selesai</div><div class="num">{{ data.summary.positions }}<span v-if="data.summary.win_rate !== null" class="text-muted"> · menang {{ data.summary.win_rate }}%</span></div></div>
        <div><div class="text-muted">Hari untung / rugi</div><div class="num">{{ data.summary.days_up }} / {{ data.summary.days_down }}</div></div>
        <div><div class="text-muted">Untung terbesar</div><div class="num" :class="changeClass(data.summary.best?.pnl)">{{ data.summary.best ? `${usd(data.summary.best.pnl)} ${data.summary.best.symbol}` : '–' }}</div></div>
        <div><div class="text-muted">Rugi terbesar</div><div class="num" :class="changeClass(data.summary.worst?.pnl)">{{ data.summary.worst ? `${usd(data.summary.worst.pnl)} ${data.summary.worst.symbol}` : '–' }}</div></div>
      </div>
      <p class="mt-3 text-[11px] text-muted">
        Hari dalam WIB. Posisi dihitung di hari ditutup (akun auto-follow: lot sinyal, seperti di Seleksi akun); posisi yang masih terbuka belum masuk.
        Realisasi = gerak harga posisi yang ditutup; Biaya = fee dan gas, ditambah dampak harga di akun strategi (di akun auto-follow dampak harga sudah masuk di harga isian); Net = Realisasi − Biaya. Untung dan Rugi terealisasi membagi Realisasi per posisi (Untung + Rugi = Total hasil).
        Persen = net terhadap ekuitas di awal hari, pekan, atau bulan itu. Di ponsel sel hanya menampilkan net; ketuk tanggal untuk rinciannya.
      </p>
    </div>
  </section>
</template>
