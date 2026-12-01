import { BPS, USDC_RAW, runBars } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const FAST_BARS = 25;
const SLOW_BARS = 240;
const TREND_WARMUP = 75;
const TREND_MIN_FILLS = 20;
const TREND_ENTRY_BPS = 18;
const TREND_EXIT_BPS = -10;
const TREND_TRAIL_BPS = 100;
const TREND_IMPACT_BPS = 20n;
const PROBE_DIP_BPS = 8;
const PROBE_TARGET_BPS = 24;
const PROBE_STOP_BPS = 20;
const PROBE_HOLD_BARS = 7;
const BUY_SLIPPAGE_BPS = 60;
const SELL_SLIPPAGE_BPS = 180;

function changeBps(price: number, reference: number): number {
  return 10_000 * (price / reference - 1);
}

const closes: number[] = [];
let confirmedFills = 0;
let pendingTrend = false;
let position: { trend: boolean; opened: number; open: number; peak: number } | undefined;

await runBars({
  onBatch(state, batch) {
    const bar = batch.bars.find(({ symbol }) => symbol === SYMBOL);
    for (const fill of batch.fills) {
      if (fill.symbol !== SYMBOL || fill.status !== 'filled' || fill.client_id.startsWith('_')) continue;
      confirmedFills++;
      if (fill.side === 'buy') {
        const open = Number(bar?.o ?? fill.price);
        position = { trend: pendingTrend, opened: batch.seq, open, peak: open };
      } else {
        position = undefined;
      }
    }
    if (!bar) return;

    const close = Number(bar.c);
    closes.push(close);
    if (closes.length > SLOW_BARS) closes.shift();
    if (state.warmingUp || closes.length < FAST_BARS) return;

    const recent = closes.slice(-FAST_BARS);
    const fastMean = recent.reduce((total, price) => total + price, 0) / recent.length;
    const slowMean = closes.reduce((total, price) => total + price, 0) / closes.length;
    const trendBps = changeBps(fastMean, slowMean);
    const trendEntry = confirmedFills >= TREND_MIN_FILLS
      && closes.length >= TREND_WARMUP
      && trendBps >= TREND_ENTRY_BPS;

    const held = state.positions.get(SYMBOL);
    if (held && position) {
      position.peak = Math.max(position.peak, close);
      const move = changeBps(close, position.open);
      const age = batch.seq - position.opened + 1;
      const exit = position.trend
        ? trendBps <= TREND_EXIT_BPS || changeBps(close, position.peak) <= -TREND_TRAIL_BPS
        : trendEntry || age >= PROBE_HOLD_BARS || move >= PROBE_TARGET_BPS || move <= -PROBE_STOP_BPS;
      if (exit) {
        return [{ side: 'sell', symbol: SYMBOL, qty: held.qty, max_slippage_bps: SELL_SLIPPAGE_BPS }];
      }
      return;
    }
    if (held || (!trendEntry && changeBps(close, Math.max(...recent)) > -PROBE_DIP_BPS)) return;

    const minimum = BigInt(state.hello.fees.min_notional_quote_units);
    const depth = BigInt(bar.c_depth[0]);
    const quoteScale = 10n ** BigInt(state.hello.capital.quote_scale);
    const impactBudget = depth * quoteScale * TREND_IMPACT_BPS / (USDC_RAW * BPS);
    const room = state.weightRoom(SYMBOL);
    let spend = trendEntry && impactBudget > minimum ? impactBudget : minimum;
    if (spend > room) spend = room;
    if (spend > state.cash) spend = state.cash;
    if (spend < minimum || depth === 0n) return;

    pendingTrend = trendEntry;
    return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: spend, max_slippage_bps: BUY_SLIPPAGE_BPS }];
  },
});
