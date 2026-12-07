import type { LotExit } from '@/lib/types'

export const orderStatusLabel: Record<string, string> = { filled: 'Terisi', pending: 'Menunggu', cancelled: 'Dibatalkan', rejected: 'Ditolak' }
export const orderStatusClass: Record<string, string> = { filled: 'text-up', pending: 'text-warn', cancelled: 'text-muted', rejected: 'text-down' }

/** Which target of a signal an exit order is: the system writes it at the start of the order's note. */
export function targetLabel(note: string | null | undefined): string | null {
  return note?.match(/^TP\d/)?.[0] ?? null
}


/** How an auto-follow lot ended (AccountReport::exitOf). */
export const lotExitLabel: Record<LotExit, string> = {
  all_targets: 'Semua target (TP3)',
  breakeven: 'Target lalu breakeven',
  stop_loss: 'Stop loss',
  signal_closed: 'Ditutup bersama sinyal',
  sold_on_sell: 'Dijual saat analisa Sell',
  data_closure: 'Penutupan data',
  other: 'Lainnya',
}
