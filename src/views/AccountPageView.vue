<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import EmptyState from '@/components/EmptyState.vue'
import EquityChart from '@/components/EquityChart.vue'
import Pager from '@/components/Pager.vue'
import PerformanceCalendar from '@/components/PerformanceCalendar.vue'
import Skeleton from '@/components/Skeleton.vue'
import StatCard from '@/components/StatCard.vue'
import { usePaged } from '@/composables/usePaged'
import { usePolling } from '@/composables/usePolling'
import { api } from '@/lib/api'
import { changeClass, dateTime, pct, price, usd } from '@/lib/format'
import { lotExitLabel } from '@/lib/orders'
import type { LotExit, StrategyKind } from '@/lib/types'

/**
 * One DEX account's page (owner, 7 Dec 2026, like FutureSim's account pages): an auto-follow account, whose positions
 * are its signal lots as Seleksi akun counts them, or a strategy account from FutureSim. Read-only.
 */
const props = defineProps<{ accountKey: string }>()

interface Row {
  id: number; token: { symbol: string | null; slug: string | null }; status: 'pending' | 'open' | 'closed'
  opened_at: string | null; closed_at: string | null; entry_price: number; exit_price: number | null; amount_usd: number
  unrealized_usd: number | null; gross_pnl: number; costs: number; net_pnl: number; r: number | null
  entry_reason: string | null; exit: LotExit | null; exit_reason: string | null
}
interface Page {
  account: {
    key: string; label: string; type: 'auto_follow' | 'strategy'; kind: StrategyKind | null; is_active: boolean; started_at: string | null
    starting_balance: number; equity: number; cash: number; fees_paid: number; return_pct: number; realized: number; realized_pct: number
    running: number; costs: number; open: number; closed: number; wins: number; win_rate: number | null; max_drawdown_pct: number | null; curve_started_at: string | null
  }
  curve: { t: number; equity: number }[]
  positions: Row[]
  closed: Row[]
}

const page = ref<Page | null>(null)
const missing = ref(false)

async function load() {
  try {
    page.value = (await api.get<Page>(`/reports/account-pages/${props.accountKey}`)).data
    missing.value = false
  } catch (error: unknown) {
    if ((error as { response?: { status?: number } }).response?.status === 404) missing.value = true
    else throw error
  }
}
usePolling(load, 60000)
watch(() => props.accountKey, () => {
  page.value = null
  load()
})

const account = computed(() => page.value?.account ?? null)
/** Ten rows per page (owner, 7 Dec 2026). */
const openPage = usePaged(computed(() => page.value?.positions ?? []))
const closedPage = usePaged(computed(() => page.value?.closed ?? []))

const kindLabel: Record<StrategyKind, string> = { main: 'Utama', shadow: 'Bayangan', experiment: 'Eksperimen', benchmark: 'Pembanding' }
const typeLabel = computed(() => (!account.value ? '' : account.value.type === 'auto_follow' ? 'Auto-follow sinyal' : `Akun strategi · ${kindLabel[account.value.kind ?? 'experiment']}`))
const fullReport = computed(() => (!account.value ? null : account.value.type === 'auto_follow' ? { name: 'reports' } : { name: 'strategy-accounts', query: { account: account.value.key } }))

function r(value: number | null): string {
  return value === null ? '–' : `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(2).replace('.', ',')}R`
}
function exitText(row: Row): string {
  return row.exit ? lotExitLabel[row.exit] : (row.exit_reason ?? '–')
}
</script>

<template>
  <div class="stack-section">
    <EmptyState v-if="missing" title="Akun tidak ditemukan" description="Pilih akun dari Seleksi akun atau Akun strategi." />
    <template v-else>
      <section class="card animate-fade-up p-4">
        <Skeleton v-if="!account" :rows="1" />
        <div v-else class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-lg font-semibold">{{ account.label }}</h1>
            <p class="text-xs text-muted">
              {{ typeLabel }} · {{ account.is_active ? 'aktif' : 'tidak aktif' }} · sejak {{ dateTime(account.started_at) }} · modal awal {{ usd(account.starting_balance) }}
            </p>
          </div>
          <div class="flex gap-2 text-xs">
            <RouterLink :to="{ name: 'selection' }" class="btn-ghost">Seleksi akun</RouterLink>
            <RouterLink v-if="fullReport" :to="fullReport" class="btn-ghost">{{ account.type === 'auto_follow' ? 'Laporan lengkap' : 'Akun strategi' }}</RouterLink>
          </div>
        </div>
      </section>

      <div class="grid grid-cols-2 gap-section md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Ekuitas" :loading="!account" :value="account ? usd(account.equity) : ''" :hint="account ? `${pct(account.return_pct)} dari modal awal` : ''" :tone="account && account.return_pct > 0 ? 'up' : account && account.return_pct < 0 ? 'down' : undefined" />
        <StatCard label="Terealisasi" :loading="!account" :value="account ? usd(account.realized) : ''" :hint="account ? `${pct(account.realized_pct)} modal · ${account.closed} posisi selesai` : ''" :tone="account && account.realized > 0 ? 'up' : account && account.realized < 0 ? 'down' : undefined" />
        <StatCard label="Berjalan" :loading="!account" :value="account ? usd(account.running) : ''" :hint="account ? `${account.open} posisi terbuka` : ''" :tone="account && account.running > 0 ? 'up' : account && account.running < 0 ? 'down' : undefined" />
        <StatCard label="Biaya terealisasi" :loading="!account" :value="account ? usd(account.costs) : ''" :hint="account ? `Fee dibayar sejak awal ${usd(account.fees_paid)}` : ''" />
        <StatCard label="Drawdown terdalam" :loading="!account" :value="account?.max_drawdown_pct == null ? '–' : `${account.max_drawdown_pct.toFixed(2)}%`" hint="Dari kurva ekuitas tercatat" />
        <StatCard label="Menang" :loading="!account" :value="account?.win_rate == null ? '–' : `${account.win_rate}%`" :hint="account ? `${account.wins} dari ${account.closed} posisi selesai` : ''" />
      </div>

      <section class="card animate-fade-up p-4">
        <h2 class="card-title pb-2">Ekuitas</h2>
        <Skeleton v-if="!page" :rows="3" />
        <template v-else>
          <EquityChart v-if="page.curve.length >= 2" :points="page.curve" :baseline="page.account.starting_balance" />
          <p v-else class="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">Kurva tampil setelah ada dua catatan ekuitas.</p>
          <p v-if="page.curve.length >= 2" class="mt-2 text-xs text-muted">
            Garis putus-putus adalah modal awal. Dicatat sejak {{ dateTime(page.account.curve_started_at) }} ({{ page.account.type === 'auto_follow' ? 'tiap 15 menit' : 'tiap jam' }}).
          </p>
        </template>
      </section>

      <PerformanceCalendar :account-key="accountKey" />

      <section class="card animate-fade-up overflow-x-auto">
        <h2 class="card-title p-4 pb-2">Posisi terbuka</h2>
        <Skeleton v-if="!page" class="p-3" :rows="2" />
        <EmptyState v-else-if="!page.positions.length" title="Tidak ada posisi terbuka" />
        <table v-else class="table">
          <thead>
            <tr><th>Token</th><th>Dibuka</th><th class="text-right!">Harga masuk</th><th class="text-right!">Nilai</th><th class="text-right!">Berjalan</th><th>Alasan masuk</th></tr>
          </thead>
          <tbody>
            <tr v-for="p in openPage.rows.value" :key="p.id">
              <td class="font-medium whitespace-nowrap">
                <RouterLink v-if="p.token.slug" :to="`/tokens/${p.token.slug}`" class="hover:text-brand">{{ p.token.symbol }}</RouterLink>
                <span v-else>{{ p.token.symbol }}</span>
                <span v-if="p.status === 'pending'" class="ml-1 rounded bg-warn/15 px-1.5 py-0.5 text-[10px] text-warn">Order limit</span>
              </td>
              <td class="text-xs whitespace-nowrap text-muted">{{ dateTime(p.opened_at) }}</td>
              <td class="num text-right">{{ price(p.entry_price) }}</td>
              <td class="num text-right">{{ usd(p.amount_usd) }}</td>
              <td class="num text-right" :class="changeClass(p.unrealized_usd)">{{ p.unrealized_usd === null ? '–' : usd(p.unrealized_usd) }}</td>
              <td class="max-w-64 truncate text-xs text-muted" :title="p.entry_reason ?? ''">{{ p.entry_reason ?? '–' }}</td>
            </tr>
          </tbody>
        </table>
        <Pager v-model="openPage.page.value" :pages="openPage.pages.value" :from="openPage.from.value" :to="openPage.to.value" :total="openPage.total.value" />
      </section>

      <section class="card animate-fade-up overflow-x-auto">
        <h2 class="card-title p-4 pb-2">Posisi selesai <span v-if="page && page.closed.length >= 500" class="font-normal text-muted">· 500 terakhir</span></h2>
        <Skeleton v-if="!page" class="p-3" :rows="3" />
        <EmptyState v-else-if="!page.closed.length" title="Belum ada posisi selesai" />
        <table v-else class="table">
          <thead>
            <tr>
              <th>Ditutup</th><th>Token</th><th class="text-right!">Masuk</th><th class="text-right!">Keluar</th><th class="text-right!">Nilai</th>
              <th class="text-right!">Gerak harga</th><th class="text-right!">Biaya</th><th class="text-right!">Bersih</th><th class="text-right!">R</th><th>Alasan keluar</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in closedPage.rows.value" :key="p.id">
              <td class="text-xs whitespace-nowrap text-muted" :title="p.opened_at ? `Dibuka ${dateTime(p.opened_at)}` : ''">{{ dateTime(p.closed_at) }}</td>
              <td class="font-medium whitespace-nowrap">
                <RouterLink v-if="p.token.slug" :to="`/tokens/${p.token.slug}`" class="hover:text-brand">{{ p.token.symbol }}</RouterLink>
                <span v-else>{{ p.token.symbol }}</span>
              </td>
              <td class="num text-right">{{ price(p.entry_price) }}</td>
              <td class="num text-right">{{ p.exit_price === null ? '–' : price(p.exit_price) }}</td>
              <td class="num text-right">{{ usd(p.amount_usd) }}</td>
              <td class="num text-right" :class="changeClass(p.gross_pnl)">{{ usd(p.gross_pnl) }}</td>
              <td class="num text-right text-muted">{{ usd(p.costs) }}</td>
              <td class="num text-right font-medium" :class="changeClass(p.net_pnl)">{{ usd(p.net_pnl) }}</td>
              <td class="num text-right" :class="changeClass(p.r)">{{ r(p.r) }}</td>
              <td class="text-xs">{{ exitText(p) }}</td>
            </tr>
          </tbody>
        </table>
        <Pager v-model="closedPage.page.value" :pages="closedPage.pages.value" :from="closedPage.from.value" :to="closedPage.to.value" :total="closedPage.total.value" />
      </section>
    </template>
  </div>
</template>
