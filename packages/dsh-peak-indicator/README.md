# dsh-peak-indicator

Browser half of **DSH Peak Hours** for DeepSeek Harness. It adds a small chip below the conversation composer and a click-to-open popup styled with DSH theme tokens.

Use this package together with [`dsh-peak-host`](../dsh-peak-host/README.md). The indicator's own Host entry is intentionally empty; it reads that package's same-origin `/plugins/dsh-peak-host/status` route.

## Install

In DSH **Plugins → Add plugin**, add the local directory `packages/dsh-peak-host` first, then `packages/dsh-peak-indicator`. Enable both. If the chip does not appear immediately, reopen the page or restart DSH.

Tested with DSH `0.3.0-rc.3` on Windows Desktop. Not published to npm.

## Behaviour

- Idle chip shows the current period and multiplier only: `● 高峰 · 2 倍计价 ▾` / `● 谷时 · 半价 ▾` (or the English equivalents).
- Clicking opens the popup: live countdown, next switch time in local timezone, the peak rule, and current prices.
- Click outside, click the chip again, or press Escape to close. The countdown timer exists only while open.
- The chip re-reads the Host snapshot at a period boundary; failed refreshes retry every 30 seconds.

## Build

From this directory:

```sh
node build.mjs
```

`client.src.js` is the source; `client.js` is the generated artifact DSH loads and must be committed. The source's dictionaries live in `locale/en.json` and `locale/zh.json` and are inlined into `client.js` by the build. From the repository root, `npm run verify` builds and runs the tests.

See the [repository README](../../README.md) for pricing rules, limitations and license.
