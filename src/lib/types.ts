export type Recommendation = 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL' | 'AVOID'
export type Side = 'buy' | 'sell'
export type OrderType = 'market' | 'limit' | 'stop_loss' | 'take_profit'
export type OrderStatus = 'pending' | 'filled' | 'cancelled' | 'rejected'
export type SignalStatus = 'pending' | 'active' | 'take_profit' | 'stop_loss' | 'invalidated' | 'expired' | 'downgraded'

export interface User {
  id: number
  name: string
  email: string
  balance_usd: number
  is_admin: boolean
  two_factor_enabled: boolean
  /** Still on the temporary password from an admin: only /change-password is allowed. */
  must_change_password: boolean
  telegram_linked: boolean
  created_at: string | null
}

export interface PortfolioSummary {
  balance_usd: number
  holdings_value_usd: number
  equity_usd: number
  starting_balance: number
  total_pnl: number
  total_pnl_pct: number
  unrealized_pnl: number
  realized_pnl: number
  fees_paid: number
  trades: number
  open_positions: number
  pending_orders: number
}

export interface NotificationSettings {
  signals: boolean
  signal_updates: boolean
  risk: boolean
  watchlist: boolean
  system: boolean
  daily_summary: boolean
  signal_min: 'BUY' | 'STRONG_BUY'
  daily_summary_hour: number
  quiet_start_hour: number
  quiet_end_hour: number
}

export interface Profile {
  user: User
  two_factor: { enabled: boolean; confirmed_at: string | null; recovery_codes_left: number }
  telegram: { available: boolean; linked: boolean; username: string | null; linked_at: string | null }
  notifications: NotificationSettings
}

export interface TopHolder {
  address: string
  percent: number
  is_locked: boolean
  is_contract: boolean | null
  is_pool: boolean
  is_burn: boolean
  tag: string | null
}

export interface SecurityCheck {
  risk_score: number
  holder_count: number | null
  top10_percent: number | null
  top_holders: TopHolder[] | null
  top1_percent: number | null
  creator_percent: number | null
  owner_percent: number | null
  lp_locked_percent: number | null
  is_honeypot: boolean | null
  buy_tax: number | null
  sell_tax: number | null
  flags: { level: 'danger' | 'warning' | 'info'; message: string }[]
  checked_at: string
}

export interface Levels {
  entry_low: number
  entry_high: number
  stop_loss: number
  take_profit_1: number
  take_profit_2: number
  take_profit_3: number
}

export interface Analysis {
  id: number
  token_id: number
  timeframe: string
  recommendation: Recommendation
  recommendation_label: string
  final_score: number
  scores: { technical: number; onchain: number; whale: number; sentiment: number; fundamental: number }
  price: number
  levels: Levels | null
  indicators?: Record<string, any>
  reasons?: string[]
  summary: string | null
  summary_provider: string | null
  token?: Token
  created_at: string
}

export interface Token {
  id: number
  /** URL key such as "JOB-SOL". */
  slug: string
  chain_id: string
  chain_label: string
  pair_address: string
  token_address: string
  symbol: string
  name: string
  quote_symbol: string | null
  dex_id: string | null
  image_url: string | null
  url: string | null
  price_usd: number | null
  price_change: { m5: number | null; h1: number | null; h6: number | null; h24: number | null }
  volume_h24: number | null
  liquidity_usd: number | null
  fdv: number | null
  market_cap: number | null
  txns_h24: { buys: number | null; sells: number | null }
  pair_created_at: string | null
  price_updated_at: string | null
  source: 'manual' | 'seed' | 'discovery'
  discovered_at: string | null
  is_pinned: boolean
  is_new: boolean
  added_at: string | null
  score_history?: { day: string; score: number }[]
  /** Whale trades of the last 24 hours (token list only); a whale is a trade of at least threshold_usd. */
  whales_24h?: { trades: number; buys: number; sells: number; buy_usd: number; sell_usd: number; threshold_usd: number }
  score_trend?: { declining: boolean; change: number | null; down_days: number; days: number }
  latest_analysis?: Analysis | null
  latest_security?: SecurityCheck | null
}

export interface Signal extends Levels {
  id: number
  token_id: number
  recommendation: Recommendation
  status: SignalStatus
  entry_price: number | null
  exit_price: number | null
  max_tp_hit: number
  /** Before costs. */
  result_r: number | null
  /** After fees and slippage. */
  net_r: number | null
  cost_r: number | null
  strategy_version: string | null
  entered_at: string | null
  closed_at: string | null
  created_at: string
  token?: Token
}

export interface Order {
  id: number
  token_id: number
  signal_id: number | null
  parent_id: number | null
  side: Side
  type: OrderType
  status: OrderStatus
  amount_usd: number | null
  quantity: number | null
  trigger_price: number | null
  take_profit_price: number | null
  stop_loss_price: number | null
  filled_price: number | null
  filled_quantity: number | null
  total_usd: number | null
  fee_usd: number | null
  slippage_pct: number | null
  realized_pnl: number | null
  note: string | null
  filled_at: string | null
  created_at: string
  token?: Token
}

/** Totals over every order matching the history filters (not just the loaded page). */
export interface OrderHistorySummary {
  orders: number
  realized_pnl: number
  fees: number
  wins: number
  losses: number
}

export interface Position {
  id: number
  token_id: number
  quantity: number
  avg_price: number
  current_price: number
  value_usd: number
  cost_usd: number
  unrealized_pnl: number
  unrealized_pnl_pct: number
  realized_pnl: number
  token: Token
}

export interface PositionTarget {
  label: string
  price: number
  filled: boolean
  filled_at: string | null
  filled_price: number | null
}

/** The open trade's exits: the stop as it is now and as placed, and each target with what already filled. */
export interface PositionPlan {
  opened_at: string | null
  signal_id: number | null
  /** The signal buy, for auto-follow lots on the token chart. */
  lot_id: number | null
  entry: number
  stop: number | null
  stop_original: number | null
  stop_breakeven: boolean
  targets: PositionTarget[]
}

export interface TradeExit {
  label: string
  type: OrderType
  at: string | null
  price: number | null
  pnl: number | null
}

/** An earlier trade in the same token, from the first buy until the position was empty again. */
export interface PastTrade {
  id: number
  opened_at: string | null
  closed_at: string | null
  signal_id: number | null
  lot_id: number | null
  buys: number
  entry: number | null
  invested_usd: number
  pnl: number
  pnl_pct: number | null
  exits: TradeExit[]
}

export interface PositionCardData extends Position {
  plan: PositionPlan
  history: PastTrade[]
  history_total: number
}

/** GET /portfolio: the same figures as the summary, plus the position cards. */
export interface Portfolio extends PortfolioSummary {
  positions: PositionCardData[]
}

export interface WhaleTrade {
  id: number
  token_id: number
  tx_hash: string
  wallet: string | null
  side: Side
  amount_usd: number
  token_amount: number | null
  price_usd: number | null
  traded_at: string
  token?: { id: number; slug: string; symbol: string; chain_id: string; image_url: string | null }
}

export interface NewsItem {
  id: number
  source: string
  title: string
  url: string
  summary: string | null
  published_at: string
  sentiment_score: number | null
  sentiment_label: 'bullish' | 'neutral' | 'bearish' | null
  sentiment_provider: string | null
  tokens?: { id: number; slug: string; symbol: string }[]
}

export interface Candle {
  open_time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface Paginated<T> {
  data: T[]
  meta: { current_page: number; last_page: number; total: number }
}

export type CandidateSource = 'geckoterminal_trending' | 'coingecko_trending' | 'dexscreener_boost' | 'jupiter_trending' | 'jupiter_organic'

export interface Candidate {
  id: number
  token_id: number | null
  chain_id: string
  chain_label: string
  pair_address: string
  token_address: string
  symbol: string
  name: string
  quote_symbol: string | null
  image_url: string | null
  url: string | null
  sources: CandidateSource[]
  price_usd: number | null
  price_change: { h1: number | null; h6: number | null; h24: number | null }
  volume_h24: number | null
  liquidity_usd: number | null
  fdv: number | null
  txns_h24: { buys: number | null; sells: number | null; buyers: number | null; sellers: number | null }
  news_mentions: number
  whale: { buy_usd: number; sell_usd: number; trades: number; buy_wallets: number; checked_at: string } | null
  security: { score: number; is_honeypot: boolean | null; flags: SecurityCheck['flags']; checked_at: string } | null
  scores: { trend: number; attention: number; whale: number | null; security: number | null; discovery: number | null }
  status: 'candidate' | 'tracked' | 'rejected'
  reasons: string[]
  pair_created_at: string | null
  first_seen_at: string
  last_seen_at: string
  token?: { id: number; slug: string; is_active: boolean; recommendation: Recommendation | null; final_score: number | null } | null
}

export interface WatchlistEvent {
  id: number
  action: 'added' | 'removed' | 'pinned' | 'unpinned'
  reason: string
  score: number | null
  created_at: string
  token: { id: number; slug: string; symbol: string; chain_id: string; image_url: string | null; is_active: boolean }
}

/** A fill drawn on the candle chart: a buy below the bar, a sale above it. */
export interface ChartMarker {
  time: number
  side: 'buy' | 'sell'
  text: string
  tone?: 'up' | 'down'
}

export type LotExit = 'all_targets' | 'breakeven' | 'stop_loss' | 'signal_closed' | 'sold_on_sell' | 'data_closure' | 'other'

export interface AccountLot {
  id: number
  token: { symbol: string; slug: string }
  signal: { id: number; recommendation: Recommendation; version: string | null; status: string; net_r: number | null }
  status: 'open' | 'closed'
  bought_at: string | null
  buy_price: number
  amount_usd: number
  targets_hit: number
  exit: LotExit | null
  closed_at: string | null
  exit_price: number | null
  pnl_usd: number
  r: number | null
  hours: number | null
  remaining: number
  unrealized_usd: number | null
}

export interface AccountLotSummary {
  lots: number
  wins: number
  win_rate: number | null
  avg_r: number | null
  total_r: number
  profit_factor: number | null
  pnl_usd: number
  signal_total_r: number
  avg_hours: number | null
}

export interface AccountReportData {
  key: string
  label: string
  version: string | null
  summary: AccountLotSummary
  criteria: { label: string; target: string; value: string; passed: boolean; progress?: number }[]
  funnel: {
    signals: number
    bought: number
    filled: number
    waiting: number
    cancelled: number
    skipped: number
    skipped_by_reason: Record<string, number>
    awaiting_entry: number
    never_entered: number
    unknown: number
    open_lots: number
    closed_lots: number
    winning_lots: number
    missed_signals: number
    missed_r: number
  }
  exits: { exit: LotExit; lots: number; total_r: number; pnl_usd: number }[]
  weeks: (AccountLotSummary & { week_start: string; cumulative_pnl_usd: number })[]
  lots: AccountLot[]
}

export interface LotDetail {
  id: number
  account: { key: string; label: string } | null
  token: { symbol: string; slug: string }
  signal: { id: number; recommendation: Recommendation; status: string; version: string | null; entry_low: number; entry_high: number; stop_loss: number; take_profits: number[] }
  stop: number | null
  fills: { id: number; at: string | null; side: 'buy' | 'sell'; type: string; price: number; quantity: number; note: string | null }[]
}

/** One auto-follow account against the selection limits (GET /api/reports/selection). */
export interface SelectionRow {
  key: string
  label: string
  status: 'active' | 'failed' | 'insufficient'
  reasons: string[]
  closed: number
  open: number
  wins: number
  even: number
  losses: number
  win_rate: number | null
  avg_r: number | null
  r_trades: number
  drawdown_pct: number
  /** Realized profit since the start (closed lots or trades only, owner 3 Dec 2026; auto-follow: this version's lots), % of the starting balance. */
  return_pct: number
  /** What is still open adds at the current price (running, not judged), % of the starting balance. */
  open_pct: number
  /** Deepest running loss since the start (equity snapshots and now), positive % of the starting balance; shown only (owner 9 Dec 2026). */
  deepest_open_loss_pct: number
  deepest_open_loss_at: string | null
  all_versions: { closed: number; win_rate: number | null; avg_r: number | null }
  account_started_at: string | null
}

/** One strategy account from FutureSim against the selection limits. */
export interface StrategySelectionRow {
  key: string
  label: string
  kind: StrategyKind
  status: 'active' | 'failed' | 'insufficient'
  reasons: string[]
  closed: number
  open: number
  pending: number
  wins: number
  even: number
  losses: number
  win_rate: number | null
  avg_r: number | null
  r_trades: number
  avg_pct: number | null
  drawdown_pct: number
  /** Realized profit since the start (closed lots or trades only, owner 3 Dec 2026; auto-follow: this version's lots), % of the starting balance. */
  return_pct: number
  /** What is still open adds at the current price (running, not judged), % of the starting balance. */
  open_pct: number
  /** Deepest running loss since the start (equity snapshots and now), positive % of the starting balance; shown only (owner 9 Dec 2026). */
  deepest_open_loss_pct: number
  deepest_open_loss_at: string | null
  started_at: string
}

export type StrategyKind = 'main' | 'shadow' | 'experiment' | 'benchmark'

/** GET /api/reports/strategy-accounts */
export interface StrategyAccountSummary {
  key: string
  label: string
  kind: StrategyKind
  is_active: boolean
  equity: number
  return_pct: number
  cash: number
  fees_paid: number
  open: number
  closed: number
  wins: number
  net_pnl: number
  started_at: string
}

/** GET /api/reports/strategy-accounts/{key} */
export interface StrategyPositionRow {
  id: number
  token: { symbol: string; slug: string | null; chain: string }
  status: 'pending' | 'open' | 'closed' | 'cancelled'
  entry_price: number
  stop: number | null
  initial_stop: number | null
  take_profit: number | null
  amount_usd: number
  price: number | null
  unrealized_usd: number | null
  net_pnl: number
  r: number | null
  adds: number | null
  entry_reason: string
  exit_reason: string | null
  opened_at: string
  closed_at: string | null
}

export interface Selection {
  limits: { min_trades: number; min_return_pct: number; min_avg_r: number; max_drawdown_pct: number; max_open_loss_pct: number }
  version: string
  version_started_at: string | null
  accounts: SelectionRow[]
  strategy_accounts: StrategySelectionRow[]
}
