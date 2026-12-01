# makefun-btc-race-4h

[![make.fun · btc-race-4h-20261201-1000](https://make.fun/badge/btc-race-4h-20261201-1000.svg)](https://make.fun/bounty/btc-race-4h-20261201-1000?utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261201-1000)
[![rank](https://make.fun/badge/btc-race-4h-20261201-1000/QGYB/makefun-btc-race-4h/rank.svg)](https://make.fun/bounty/btc-race-4h-20261201-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261201-1000)
[![reward](https://make.fun/badge/btc-race-4h-20261201-1000/QGYB/makefun-btc-race-4h/reward.svg)](https://make.fun/bounty/btc-race-4h-20261201-1000?utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261201-1000)

QGYB's long-only cbBTC paper-trading entry for the make.fun four-hour race. It trades small pullbacks and increases size when a broader uptrend develops.

## Why this line works

A close at least 8 bps below its 25-bar closing high can trigger a minimum-size buy. The exit uses a 24 bps target, a 20 bps stop or a seven-bar holding limit. These thresholds measure moves from the entry bar's open. Orders fill at the following bar's open, so realized returns also reflect the next price and execution costs.

The entry uses small positions for at least its first 20 fills to build trade count before risking more capital. Once enough bars and fills are available, a 25-bar average above the trailing average of up to 240 closes can justify a larger position. Close depth limits its size, and a weakening trend or a 100 bps trailing stop triggers an exit.

The official 24-hour dev replay earned 12.573286 USDC after costs, with 187 filled orders and 1.5677565% maximum drawdown. A separate scratch replay reached 20 fills in all 81 sampled four-hour slices of the dev tape, but five of the six non-overlapping slices lost money. Those slices share the development data used to choose the strategy.

## Run it

From this directory, run `node main.ts` under Node.js 22 (22.18 or later for default type stripping). The replay harness supplies newline-delimited protocol messages on stdin and reads replies from stdout.
