[![Bounty](https://make.fun/badge/boost-x-daily-20261227-2000.svg)](https://make.fun/bounty/boost-x-daily-20261227-2000)
[![Rank](https://make.fun/badge/boost-x-daily-20261227-2000/siguzam/boost-x-20261227-entry/rank.svg)](https://make.fun/bounty/boost-x-daily-20261227-2000)
[![Reward](https://make.fun/badge/boost-x-daily-20261227-2000/siguzam/boost-x-20261227-entry/reward.svg)](https://make.fun/bounty/boost-x-daily-20261227-2000)

# Boost X Daily Entry

This entry contains four quote posts boosting make.fun on X. Each quote refers to a liked make.fun post and carries its own play code.

## Quote posts and play codes

1. [Quote post](https://x.com/S1guzam/status/2137559230546907243) — `makefun-bench-chisel-avocado`
2. [Quote post](https://x.com/S1guzam/status/2137559842516811885) — `makefun-manatee-pond-mosaic`
3. [Quote post](https://x.com/S1guzam/status/2137561348091548022) — `makefun-flannel-polka-alpaca`
4. [Quote post](https://x.com/S1guzam/status/2137561600018259996) — `makefun-sprocket-ballad-vinyl`

## Run the validator

With Node 22, run `node main.ts` from this directory. By default, the validator reads `/bot/POSTS.json` and writes the verified file to `/output/POSTS.json`. Set `MAKEFUN_BOT_DIR` or `MAKEFUN_OUTPUT_DIR` to change those directories.

The validator requires exactly four string URLs matching the S1guzam status format. It rejects duplicate ids, ids that are not strictly increasing in posting order, and ids that differ from the expected quote post at any position. On success, it writes pretty-printed JSON and reports the round and post count.
