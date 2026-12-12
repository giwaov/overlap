# Overlap · Solana field notes
[Open the live dashboard](https://overlap-giwaov.onrender.com/) · [Watch the 81-second demo on X](https://x.com/0xGiwax/status/2131823675724923151) · [Read the briefing](https://overlap-giwaov.onrender.com/#briefing)

**5,527 trades in each pool. 764 traders in one, 2,224 in the other.**

Overlap finds pairs of Solana pools with similar activity and shows what that headline conceals. A reporter can choose the matching variable and sample floor, compare the two pools, audit the arithmetic and export a dated chart, caption and CSV. Created for Long Tail in December 2026 by [Giwa](https://x.com/0xGiwax).

![Participation comparison](docs/participation.png)

## Try the live demo

The dashboard opens on the December 12 comparison so the example stays reproducible. Select **Trade size** to see why the volume differs by 9.67×. Choose **Refresh data** to load the latest available Solana pools, then **Discover** to compare the closest matches. The free host may need about a minute to wake up after inactivity.

### Follow a story across time

[Open the briefing](https://overlap-giwaov.onrender.com/#briefing). In two December 12 one-hour readings, JOB/SOL volume fell 71.7% even as unique traders rose from 155 to 163. Trades per trader fell from 5.60 to 3.10 and mean size fell from $87.37 to $42.40. **Inspect** shows the arithmetic and 48 closed UTC hours of volume. The longer view matters. The most recent full 24 hours totaled $1.076M against $881K for the preceding 24, even with that weaker one-hour reading.

![An automatic comparison of two one-hour readings](docs/briefing.png)

**Download notes** exports the findings and pool URLs. Briefing matches addresses from the earlier replay and the 18:32 UTC public pull, requires at least 100 unique traders and positive volume per window, prioritizes opposite directions, then sorts by the absolute percentage-point gap between volume and trader growth. This is an editorial ranking. Pools missing from one pull drop out. Each refresh recalculates the briefing against the original replay until two live reads at least an hour apart are available in this tab. Reset clears the session. No background collection or user tracking.

In **Pools**, try the JOB mint `9Pq7aLAbhDG2tTnS22cm6kuysZVcZpLFE368HWuypump`. Choose a pool to see its one-hour activity and volume history. Mint results stay separate from the replay.

## Run in under a minute

Open index.html. The embedded 12 December 2026 observation runs without credentials. Choose Both sides and Trade size, then Check the math. In Discover, change the matching variable or sample floor. Use the A/B controls in the explorer to construct a comparison manually. Reset returns to the original pair.

For the optional server, use Node 22+ with no package installation.

```sh
node test.mjs
node server.mjs
```

Open http://127.0.0.1:3000 and select Refresh data. The server tries the public API without a key. For Analyst access copy .env.example to .env privately, set COINGECKO_PRO_API_KEY and launch with `node --env-file=.env server.mjs`. Do not publish or commit .env. The project contains no key. The test runs the recorded data assertions first, then checks a local ephemeral server and reports whether the public feed is reachable.

For Node hosting use `node server.mjs`, HOST=0.0.0.0, the host's assigned PORT and its secret manager. For static hosting, serve index.html alone. Static refresh uses the public endpoint directly and depends on browser cross-origin access. The dated view remains available if refresh fails.

## Deploy on Render

Create a Blueprint using this repository and the included render.yaml. The service starts without credentials. Add COINGECKO_PRO_API_KEY privately in the service environment for Analyst access. Check /api/pools and the provider label after refreshing. Public requests from shared hosts can fail. All three routes have a browser fallback to GeckoTerminal. If both fail, Try JOB provides a labeled recorded sample, and Refresh leaves the displayed data intact. The test suite also checks how the server handles unavailable upstream data.

## How CoinGecko API is used

A configured backend requests [CoinGecko trending pools](https://docs.coingecko.com/reference/trending-pools-network) at GET /api/v3/onchain/networks/solana/trending_pools with the x-cg-pro-api-key header. On request failure or insufficient one-hour unique trader coverage it tries [CoinGecko's public GeckoTerminal onchain API](https://api.geckoterminal.com/api/v2/networks/solana/trending_pools). The browser can also fall back to the public API. The server caches successful responses for 60 seconds and coalesces requests. The proxy returns activity fields or timestamp and USD volume pairs, with retrieval metadata. The same provider order applies to /api/token/{mint} (onchain networks/solana/tokens/{mint}/pools) and /api/history/{pool} (networks/solana/pools/{pool}/ohlcv/hour). Volume comes from the sixth candle field. The JOB history replay was retrieved at 18:33 UTC on December 12. Missing bars suppress the affected 24h total and the current partial hour is excluded.

The replay uses that public API's first page retrieved 12 December 2026. It stores 20 pool addresses with 1h, 6h and 24h counts and USD volumes rounded to cents. Exact sampling second unavailable. This is a reproducible single observation. Later results will change. The replay arrays contain buyers, sellers, unique traders, buys plus sells, and USD volume, in that order. Live refresh timestamps are retrieval times, not block times.

## How Solana is used

Each observation is keyed by a Solana pool address. Follow either Source link to inspect the specific pool. Two Punch/SOL pools in this sample illustrate why symbols alone are unreliable. We never sum distinct trader counts across addresses. Wallet access is unnecessary.

![Volume equation](docs/bridge.png)

## Reproduce the lead

The 1h floor of 100 unique traders leaves 14 of 20 pools and 91 possible pairs. Rank by absolute difference divided by the larger trade count. Break ties by the largest ratio of unique traders. The closest match is exact.

| One-hour observation | BEAT/SOL | PREDICT/SOL |
|---|---:|---:|
| Buys + sells | 2,921 + 2,606 | 4,120 + 1,407 |
| Trades | 5,527 | 5,527 |
| Unique traders | 764 | 2,224 |
| Trades per trader | 7.23 | 2.49 |
| Buyers + sellers − unique | 434 + 476 − 764 | 2,222 + 23 − 2,224 |
| Implied both sides | 146 | 21 |
| Volume | $160,824.33 | $1,555,899.08 |
| Mean trade size | $29.10 | $281.51 |

Volume equals unique traders × trades per trader × mean trade size. Here the first two factors cancel in the ratio because both pools processed the same number of trades. The 9.67-fold difference in volume follows directly from mean trade size. Ratios are computed before display rounding. This identity describes the totals and cannot establish causality.

The outer arc runs clockwise from twelve o’clock. Participation shows unique traders divided by trades, Both sides shows estimated two-way traders divided by all unique traders, and Trade size scales each mean against the larger mean. The inner woven pattern is decorative. The center comparison uses the larger value divided by the smaller. The volume equation below uses the second pool divided by the first. Use the center button to swap sides.



## Limits

A trader ID may be automated. Several IDs can belong to one person. The overlap estimate assumes unique traders are the union of buyers and sellers. It cannot determine round trips or trading intent. A high mean does not imply a high median. Matching on one variable does not control for age, incentives, venue or base token. Newly launched pools can have shorter histories. Rolling windows overlap. Trending pools are a selected sample. No prediction or recommendation is implied.

![Story export](docs/story.png)

Data by [GeckoTerminal](https://www.geckoterminal.com/) · [CoinGecko API](https://www.coingecko.com/en/api).

