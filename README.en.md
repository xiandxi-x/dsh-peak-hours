<p align="center"><img src="packages/dsh-peak-indicator/icon.svg" width="72" height="72" alt="DSH Peak Hours icon"></p>

<h1 align="center">DSH Peak Hours</h1>

<p align="center">A small DeepSeek peak / off-peak pricing indicator for DeepSeek Harness. The chip shows the period; click it to see the countdown.</p>

[中文说明](README.md) · [Changelog](CHANGELOG.md)

> Unofficial community project, not affiliated with DeepSeek. Pricing and periods are informational only; your actual DeepSeek bill is authoritative.

## What it does

- **Compact chip** below the conversation composer: `● Peak · 2× pricing ▾` or `● Off-peak · half price ▾`. It does not tick on the chip.
- **Click-to-open popup** with a large countdown, the next switch time in your local timezone, the full peak schedule, and the current CNY prices for both models.
- **Quiet while closed**: no per-second timer and no periodic polling when the popup is closed. The chip re-reads only when the known period ends. The one-second clock runs only while the popup is open and stops when you click outside, click the chip again, or press Escape.
- **Host theme and locale aware**: uses DSH theme tokens and follows light/dark appearance; labels follow the active interface language (Chinese/English).
- **Local only**: no telemetry, no DeepSeek API calls, no reading of conversations or usage records. The Host computes from its own clock and a built-in table; the page requests only a same-origin DSH Host route.

## Pricing rules built in

Beijing time (UTC+8), **Monday–Friday 09:00–12:00 and 14:00–18:00** is peak; every other hour is off-peak. That is 01:00–04:00 and 06:00–10:00 UTC. Weekends and Chinese public holidays are off-peak all day, including adjusted weekend workdays. Peak rates are twice off-peak rates.

| Model ID | Period | Cache hit (CNY / 1M tokens) | Cache miss | Output |
|---|---|---:|---:|---:|
| `deepseek-flash` | Peak | 0.04 | 2 | 8 |
| `deepseek-flash` | Off-peak | 0.02 | 1 | 4 |
| `deepseek-v4-pro` | Peak | 0.3 | 9 | 27 |
| `deepseek-v4-pro` | Off-peak | 0.15 | 4.5 | 13.5 |

**Limitations**

- The schedule and price table are static data transcribed from public DeepSeek documentation when this project was written. They are an estimate, not a live bill. When DeepSeek changes prices, update `dsh-peak-host`.
- The built-in Chinese public-holiday table covers 2025–2026. In later years not yet added, a weekday holiday is treated as an ordinary weekday. Add the new State Council schedule each year.
- Beijing time is assumed to be a fixed UTC+8; the popup's wall-clock labels use the browser's local timezone.
- The countdown advances on the browser clock. A large Host/browser clock skew can shift the displayed remaining time.

## Repository layout

```text
.
├─ packages/
│  ├─ dsh-peak-host/        # Host-only clock, price table, same-origin JSON route
│  └─ dsh-peak-indicator/   # Browser status-bar chip + popup; empty Host entry
├─ test/                    # Node test runner: clock, prices, manifests, bundle freshness
├─ .github/workflows/ci.yml
└─ package.json             # build/test scripts only; no runtime dependencies
```

The two-bundle split keeps the data service independent from the interface: `dsh-peak-host` declares no `dsh.client` and never enters the browser client module table. `dsh-peak-indicator` only renders UI, so a failure to load it costs a chip, not the chat interface.

```mermaid
flowchart LR
  UI["dsh-peak-indicator<br/>browser status-bar chip + popup"] -->|"same-origin GET /plugins/dsh-peak-host/status"| HOST["dsh-peak-host<br/>Host clock + price table"]
```

## Install

**Requirements:** a working DeepSeek Harness Desktop / Web installation. The declared and verified environment is **DSH 0.3.0-rc.3 on Windows Desktop**; other versions are not promised. Node.js ≥ 22.19.0 is needed only for development/build. Installation is from local directories; these packages are not published to npm.

1. Clone the repository (or download and extract the ZIP):

   ```sh
   git clone https://github.com/xiandxi-x/dsh-peak-hours.git
   ```

2. In DSH open **Plugins → Add plugin** and select these two local package directories in order:

   ```text
   packages/dsh-peak-host
   packages/dsh-peak-indicator
   ```

3. Make sure both bundles are enabled. If the chip does not appear right away, reopen the page or restart DSH, then open a session and look below the message input.

4. `dsh-peak-indicator` alone is not enough: without `dsh-peak-host` the chip has no snapshot and only shows a loading/error state. If you want only the data service, enable `dsh-peak-host` alone.

To uninstall, remove/disable these two packages in Plugins. Do not remove unrelated official or third-party bundles.

## Use

- While idle, only the small chip is visible and nothing ticks.
- **Click the chip** to open the popup: countdown refreshes every second, showing the ending/starting time and current prices.
- **Click again, click outside, or press Escape** to close. The countdown timer is cleared.
- At a period boundary, the chip re-reads the snapshot even while closed. A failed refresh retries after 30 seconds instead of busy-looping.

### Host JSON route (optional)

`dsh-peak-host` registers on the DSH Web server:

```http
GET /plugins/dsh-peak-host/status
GET /plugins/dsh-peak-host/status?at=2026-10-19T10:30:00%2B08:00
```

`at` accepts any ISO 8601 instant; omit it for the current time. The route is same-origin and protected by DSH's own access controls; it is not a public internet API. Fields: `peak` (current period), `boundaryMs` (epoch milliseconds when the current period ends / next begins), `windows` (Beijing-time minutes of day, inclusive start / exclusive end), `rows` (CNY per million tokens for the active column).

## Development

No dependencies to install. Uses the Node.js built-in test runner and a small build script:

```sh
npm run build    # inline locale/*.json into client.js
npm test         # clock, holidays, price snapshot, client artifact and manifests
npm run verify   # build + test
```

- Edit `packages/dsh-peak-indicator/client.src.js`, then run `npm run build` and commit the regenerated `client.js`. `client.js` is the self-contained script DSH's client module table loads; do not hand-edit it.
- Edit `packages/dsh-peak-host/index.js` for periods/prices and extend `test/host-clock.test.mjs`.
- CI runs `npm run verify` and checks that the committed `client.js` matches a fresh build.

## License

[MIT](LICENSE). The icon is original artwork for this project. DeepSeek and DeepSeek Harness names belong to their respective owners.
