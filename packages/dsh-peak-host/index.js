/**
 * Host-only DeepSeek peak / off-peak service.
 *
 * This package deliberately has no browser half: no `dsh.client` declaration
 * and no `exports["./client"]`. Everything below runs in the Host process, so
 * the UI bundle can be installed, disabled, or replaced independently.
 *
 * What it does: keeps the published pricing clock and serves the current
 * period as JSON at
 *
 *   GET /plugins/dsh-peak-host/status   → period, boundary, prices
 *   GET /plugins/dsh-peak-host/status?at=2026-10-19T10:30:00%2B08:00  → any instant
 *
 * Policy (https://api-docs.deepseek.com/quick_start/pricing): peak hours are
 * 01:00-04:00 and 06:00-10:00 UTC, Monday through Friday, excluding Chinese
 * public holidays; every other hour is off-peak and billed at half the peak
 * price, including weekends and Chinese public holidays in full. That is
 * Beijing time 09:00-12:00 and 14:00-18:00. The rule counts a calendar day,
 * not the working schedule: a Saturday or Sunday is off-peak in full even on
 * an adjusted workday, and a public holiday is off-peak in full even on a
 * Monday-Friday.
 *
 * Public-holiday dates are not derivable from the rule, so the table below
 * lists the 2025 and 2026 State Council holiday entries. A year the table does
 * not cover has no weekday holiday, which prices a holiday weekday at the peak
 * row — reads high rather than low, the safer direction for a pricing hint.
 *
 * @module dsh-peak-host
 */

/** Route prefix this plugin owns. */
export const ROUTE = '/plugins/dsh-peak-host/status'

/** Beijing time is UTC+8 all year (China has no daylight saving). */
const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000
const MINUTE_MS = 60_000
const DAY_MS = 86_400_000

/** Published peak windows, minutes of day in Beijing time. */
const PEAK_WINDOWS = [
  { from: 9 * 60, to: 12 * 60 },
  { from: 14 * 60, to: 18 * 60 },
]

/** Published rows, CNY per million tokens. Off-peak is half of peak. */
const PRICE_ROWS = [
  {
    id: 'deepseek-flash',
    label: 'V4.1-Flash',
    cacheHit: { peak: 0.04, offPeak: 0.02 },
    inputMiss: { peak: 2, offPeak: 1 },
    output: { peak: 8, offPeak: 4 },
  },
  {
    id: 'deepseek-v4-pro',
    label: 'V4-Pro',
    cacheHit: { peak: 0.3, offPeak: 0.15 },
    inputMiss: { peak: 9, offPeak: 4.5 },
    output: { peak: 27, offPeak: 13.5 },
  },
]

/**
 * Public holiday dates as inclusive `[first, through]` ranges, Beijing time.
 * Only holidays are listed: an adjusted workday that lands on a weekend is
 * off-peak by the weekend rule anyway, so it needs no entry.
 */
const HOLIDAY_RANGES = [
  ['2025-01-01', '2025-01-01'], // New Year
  ['2025-01-28', '2025-02-04'], // Spring Festival
  ['2025-04-04', '2025-04-06'], // Qingming
  ['2025-05-01', '2025-05-05'], // Labour Day
  ['2025-05-31', '2025-06-02'], // Dragon Boat
  ['2025-10-01', '2025-10-08'], // National Day + Mid-Autumn
  ['2026-01-01', '2026-01-03'], // New Year
  ['2026-02-15', '2026-02-23'], // Spring Festival
  ['2026-04-04', '2026-04-06'], // Qingming
  ['2026-05-01', '2026-05-05'], // Labour Day
  ['2026-06-19', '2026-06-21'], // Dragon Boat
  ['2026-09-25', '2026-09-27'], // Mid-Autumn
  ['2026-10-01', '2026-10-07'], // National Day
]

/** Expand one inclusive range into its dates. */
function expandRange(first, through) {
  const out = []
  const start = Date.parse(`${first}T00:00:00Z`)
  const end = Date.parse(`${through}T00:00:00Z`)
  for (let ms = start; ms <= end; ms += DAY_MS) out.push(new Date(ms).toISOString().slice(0, 10))
  return out
}

/** Holiday set keyed by Beijing calendar date. */
const HOLIDAYS = new Set(HOLIDAY_RANGES.flatMap(([first, through]) => expandRange(first, through)))

/** Beijing midnight of the calendar date `date`, as an epoch instant. */
function beijingMidnight(date) {
  return Date.parse(`${date}T00:00:00Z`) - BEIJING_OFFSET_MS
}

/** Beijing calendar date holding the instant `ms`. */
function beijingDate(ms) {
  return new Date(ms + BEIJING_OFFSET_MS).toISOString().slice(0, 10)
}

/** Minutes of day on the Beijing clock for `ms`. */
function beijingMinuteOfDay(ms) {
  const shifted = new Date(ms + BEIJING_OFFSET_MS)
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes()
}

/** Day of week of a calendar date, 0 = Sunday. */
function weekdayOf(date) {
  return new Date(`${date}T00:00:00Z`).getUTCDay()
}

/** Whether a Beijing calendar date can carry peak hours at all. */
function isPeakEligibleDay(date) {
  const weekday = weekdayOf(date)
  if (weekday === 0 || weekday === 6) return false
  return !HOLIDAYS.has(date)
}

/** `ms` floored to the Beijing minute. */
function floorToMinute(ms) {
  return ms - (ms + BEIJING_OFFSET_MS) % MINUTE_MS
}

/**
 * Where the clock stands at `ms`.
 * @param {number} ms - epoch milliseconds.
 * @returns {{ peak: boolean, boundaryMs: number }} `peak` is the period in
 *   force; `boundaryMs` is the instant it ends (the close of the current peak
 *   window, or the open of the next one).
 */
export function periodAt(ms) {
  const minute = floorToMinute(ms)
  const date = beijingDate(minute)
  const minuteOfDay = beijingMinuteOfDay(minute)
  if (isPeakEligibleDay(date)) {
    const current = PEAK_WINDOWS.find((w) => minuteOfDay >= w.from && minuteOfDay < w.to)
    if (current !== undefined) {
      return { peak: true, boundaryMs: minute + (current.to - minuteOfDay) * MINUTE_MS }
    }
    for (const w of PEAK_WINDOWS) {
      if (w.from > minuteOfDay) return { peak: false, boundaryMs: minute + (w.from - minuteOfDay) * MINUTE_MS }
    }
  }
  // Next peak-eligible day's morning window. A full week always contains one,
  // so the closing fallback only keeps a malformed clock from looping.
  for (let i = 1; i <= 8; i += 1) {
    const next = beijingDate(beijingMidnight(date) + i * DAY_MS)
    if (isPeakEligibleDay(next)) {
      return { peak: false, boundaryMs: beijingMidnight(next) + PEAK_WINDOWS[0].from * MINUTE_MS }
    }
  }
  return { peak: false, boundaryMs: ms + DAY_MS }
}

/**
 * Full answer: the period, when it ends, and what it costs.
 * @param {number} ms - epoch milliseconds.
 */
export function snapshotAt(ms) {
  const { peak, boundaryMs } = periodAt(ms)
  const column = peak ? 'peak' : 'offPeak'
  return {
    source: 'dsh-peak-host',
    peak,
    boundaryMs,
    boundaryInMs: Math.max(0, boundaryMs - ms),
    nowMs: ms,
    date: beijingDate(ms),
    windows: PEAK_WINDOWS,
    rows: PRICE_ROWS.map((row) => ({
      id: row.id,
      label: row.label,
      cacheHit: row.cacheHit[column],
      inputMiss: row.inputMiss[column],
      output: row.output[column],
    })),
  }
}

/** Write a JSON response that is never cached. */
function sendJson(res, status, value) {
  const payload = JSON.stringify(value)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(payload)
}

/** GET/HEAD-only handler; `?at=<ISO instant>` answers for any moment. */
function statusHandler() {
  return (req, res) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { Allow: 'GET, HEAD' })
        res.end()
        return
      }
      const at = new URL(req.url ?? ROUTE, 'http://dsh.invalid').searchParams.get('at')
      let ms = Date.now()
      if (at !== null) {
        const parsed = Date.parse(at)
        if (Number.isNaN(parsed)) {
          sendJson(res, 400, { error: 'at must be an ISO 8601 instant' })
          return
        }
        ms = parsed
      }
      sendJson(res, 200, snapshotAt(ms))
    } catch (error) {
      sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) })
    }
  }
}

/**
 * Host plugin body: register the status route when the profile has a Web
 * server, and nothing else. No other registrations, so the plugin is inert in
 * a profile without HTTP.
 * @param ctx - Host context.
 */
export function apply(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => {
      const dispose = webCtx.webServer.register({
        kind: 'exact',
        path: ROUTE,
        handler: statusHandler(),
      })
      return () => {
        dispose()
      }
    }, 'dsh-peak-host: status route')
  })
}

export const name = 'dsh-peak-host'
