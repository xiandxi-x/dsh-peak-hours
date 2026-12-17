# dsh-peak-host

Host-only half of **DSH Peak Hours** for DeepSeek Harness. It owns the DeepSeek peak/off-peak clock, the static CNY price table and a same-origin JSON status route. It has **no browser half**: no `dsh.client` declaration and no `./client` export.

## Install

In DSH **Plugins → Add plugin**, add the local directory `packages/dsh-peak-host`. Pair it with [`dsh-peak-indicator`](../dsh-peak-indicator/README.md) for the status-bar UI.

Tested with DSH `0.3.0-rc.3` on Windows Desktop. Not published to npm.

## Route

```http
GET /plugins/dsh-peak-host/status
GET /plugins/dsh-peak-host/status?at=2026-10-19T10:30:00%2B08:00
```

Returns JSON with `peak`, `boundaryMs`, `boundaryInMs`, `nowMs`, `date`, `windows` and the active price rows. `at` is optional ISO 8601. The route is registered on DSH's `webServer` and protected by DSH's own access controls.

## Rules and limitations

Peak is Beijing time Monday–Friday 09:00–12:00 and 14:00–18:00; weekends and Chinese public holidays are off-peak all day. Prices are CNY per million tokens; off-peak is half of peak.

The schedule/prices are static data transcribed when this project was written, not live DeepSeek billing. The holiday table covers 2025–2026; later years are treated as ordinary weekdays. See the [repository README](../../README.md) for the full price table and disclaimers.
