/**
 * Browser half of dsh-peak-indicator.
 *
 * Seats one compact chip in the composer dock below the input card. The chip
 * shows the current DeepSeek pricing period (高峰 / 谷时) and multiplier, and
 * is static between switches. Clicking it opens a popup with the countdown,
 * next switch time, pricing rule and price table.
 *
 * See `build.mjs` for this file's generated output, `client.js`. The clock
 * and price book live in `dsh-peak-host`; this half only reads that plugin's
 * same-origin JSON snapshot. Its one-second countdown runs only while the
 * popup is open and stops when it closes.
 *
 * @module dsh-peak-indicator/client
 */

window.__ModuleLoader__.load({
  id: 'dsh-peak-indicator',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Host route the snapshot is read from (served by dsh-peak-host). */
    const ROUTE = '/plugins/dsh-peak-host/status'

    /** Locale namespace of this plugin's own strings. */
    const NS = 'dsh-peak-indicator'

    /** Dictionaries inlined by build.mjs, keyed by built-in locale id. */
    // >>> DICTS
    const DICTS =     {
      "en": {
        "meta": {
          "title": "Peak Hours Indicator",
          "description": "Shows whether DeepSeek is in peak or off-peak pricing below the conversation input; click to expand the countdown and the price table."
        },
        "loading": "Peak hours…",
        "title": "DeepSeek pricing window",
        "peak": "Peak",
        "offPeak": "Off-peak",
        "times": "{n}× pricing",
        "halfPrice": "half price",
        "endsIn": "ends in {count}",
        "startsIn": "peak in {count}",
        "endsInLabel": "Peak ends in",
        "startsInLabel": "Peak starts in",
        "endsAtLabel": "Ends at",
        "startsAtLabel": "Starts at",
        "rule": "Peak hours: Beijing time Monday–Friday 09:00–12:00 and 14:00–18:00 (01:00–04:00 and 06:00–10:00 UTC).",
        "holidayNote": "Weekends and Chinese public holidays are off-peak all day. Holiday dates are checked against the 2025–2026 State Council calendar; a later year is priced as a regular weekday.",
        "priceHead": "CNY / 1M tokens",
        "unit": "hit / miss / output",
        "rowPeak": "peak",
        "rowOffPeak": "off-peak",
        "columns": "order: cache hit · cache miss · output",
        "error": "Peak hours unavailable: {message}",
        "stale": "Last refresh failed: {message}. Showing the previous reading."
      },
      "zh": {
        "meta": {
          "title": "峰谷时段指示",
          "description": "在对话输入框下方显示 DeepSeek 当前是高峰还是空闲计价时段，点击展开切换倒计时与价格表。"
        },
        "loading": "峰谷时段…",
        "title": "DeepSeek 计价时段",
        "peak": "高峰",
        "offPeak": "谷时",
        "times": "{n} 倍计价",
        "halfPrice": "半价",
        "endsIn": "{count} 后结束",
        "startsIn": "{count} 后进入高峰",
        "endsInLabel": "距高峰结束",
        "startsInLabel": "距进入高峰",
        "endsAtLabel": "结束时刻",
        "startsAtLabel": "开始时刻",
        "rule": "高峰时段：北京时间周一至周五 09:00–12:00、14:00–18:00（UTC 01:00–04:00、06:00–10:00）。",
        "holidayNote": "周末与中国法定节假日全天按空闲计费；节假日按 2025–2026 年国务院公布日历核对，更晚年份按普通工作日处理。",
        "priceHead": "人民币 / 百万 tokens",
        "unit": "命中 / 未命中 / 输出",
        "rowPeak": "高峰价",
        "rowOffPeak": "空闲价",
        "columns": "顺序：缓存命中 · 缓存未命中 · 输出",
        "error": "无法获取峰谷时段：{message}",
        "stale": "最近一次刷新失败：{message}，显示的是上一次结果。"
      }
    }
    // <<< DICTS

    /** A zero-argument disposer for paths that have nothing to undo. */
    const NOOP = () => {}

    /** Style tag id shared by every mount of this module. */
    const STYLE_ID = 'dsh-peak-indicator-styles'

    /** Slow freshness interval for the host snapshot while the popup is open. */
    const RELEASE_MS = 10 * 60_000

    /** Retry delay when a host refresh fails at a period boundary. */
    const RETRY_AFTER_FAILURE_MS = 30_000

    /**
     * Chip + popup styles, matched to the host's own foot-card look: the same
     * 1px subtle border, layer-1 fill, 10px radius, 12px padding, 8px gap and
     * 10px secondary caption text the shipped status cards use. Only theme
     * tokens are referenced, so light/dark follow automatically.
     */
    const CSS = `
      .dpi-wrap { position: relative; display: inline-flex; align-items: center; margin-left: auto; }
      .dpi-wrap:has(.dpi-card) { z-index: 40; }
      .dpi-chip {
        display: inline-flex; align-items: center; gap: 6px;
        appearance: none; box-sizing: border-box;
        height: 20px; padding: 0 8px 0 6px; border-radius: 10px;
        border: 1px solid var(--dsw-alias-border-l1);
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-secondary);
        font: 500 11px/1 system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
        font-variant-numeric: tabular-nums; cursor: pointer; user-select: none;
        white-space: nowrap; transition: border-color 120ms ease, color 120ms ease;
      }
      .dpi-chip:hover { border-color: var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); }
      .dpi-chip:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
      .dpi-chip[data-peak="true"] {
        color: var(--dsw-alias-state-warn-primary);
        border-color: var(--dsw-alias-state-warn-primary);
      }
      .dpi-dot {
        width: 6px; height: 6px; border-radius: 50%; flex: none;
        background: var(--dsw-alias-state-success-primary);
      }
      .dpi-chip[data-peak="true"] .dpi-dot { background: var(--dsw-alias-state-warn-primary); }
      .dpi-sep { opacity: 0.4; }
      .dpi-caret { opacity: 0.5; font-size: 9px; margin-left: 1px; }
      .dpi-card {
        display: block; position: absolute; bottom: calc(100% + 8px); right: 0;
        width: 312px; padding: 12px; border-radius: 10px;
        border: 1px solid var(--dsw-alias-border-l1);
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
        font: 400 12px/1.55 system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
        font-variant-numeric: tabular-nums; white-space: normal;
        animation: dpi-in 120ms ease-out;
      }
      @keyframes dpi-in {
        from { opacity: 0; transform: translateY(3px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .dpi-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
      .dpi-title { font-weight: 600; font-size: 12px; color: var(--dsw-alias-label-primary); }
      .dpi-badge {
        flex: none; padding: 1px 6px; border-radius: 999px;
        font-size: 10px; font-weight: 500;
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-secondary);
        border: 1px solid var(--dsw-alias-border-l1);
      }
      .dpi-card[data-peak="true"] .dpi-badge {
        color: var(--dsw-alias-state-warn-primary);
        border-color: var(--dsw-alias-state-warn-primary);
      }
      .dpi-card[data-peak="false"] .dpi-badge { color: var(--dsw-alias-state-success-primary); }
      .dpi-metrics {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px;
        margin-top: 10px; padding: 8px 0;
        border-top: 1px solid var(--dsw-alias-border-l1);
        border-bottom: 1px solid var(--dsw-alias-border-l1);
      }
      .dpi-metric-label { font-size: 10px; color: var(--dsw-alias-label-secondary); }
      .dpi-metric-value {
        font-size: 15px; font-weight: 600; line-height: 1.3;
        color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums;
      }
      .dpi-metric-value.dpi-warn { color: var(--dsw-alias-state-warn-primary); }
      .dpi-line { margin-top: 8px; color: var(--dsw-alias-label-secondary); }
      .dpi-table { margin-top: 8px; }
      .dpi-row {
        display: flex; justify-content: space-between; gap: 12px;
        padding: 2px 0; color: var(--dsw-alias-label-secondary);
      }
      .dpi-row.dpi-row-head { color: var(--dsw-alias-label-secondary); opacity: 0.85; font-size: 10px; }
      .dpi-row > span:last-child { color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }
      .dpi-sub {
        margin-top: 8px; padding-top: 8px;
        border-top: 1px solid var(--dsw-alias-border-l1);
        font-size: 10px; line-height: 1.5; color: var(--dsw-alias-label-secondary);
      }
      @media (prefers-reduced-motion: reduce) {
        .dpi-chip { transition: none; }
        .dpi-card { animation: none; }
      }
    `

    /** Two-digit zero pad. */
    const pad = (n) => String(n).padStart(2, '0')

    /** `MM:SS` (or `H:MM:SS`) for a duration in milliseconds. */
    function formatDuration(ms) {
      const total = Math.max(0, Math.floor(ms / 1000))
      const hours = Math.floor(total / 3600)
      const minutes = Math.floor((total % 3600) / 60)
      const seconds = total % 60
      return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`
    }

    /** Local wall-clock `HH:MM` of an instant. */
    function formatClock(ms) {
      const d = new Date(ms)
      return `${pad(d.getHours())}:${pad(d.getMinutes())}`
    }

    /** Whether two instants fall on different local calendar days. */
    function crossesDay(fromMs, toMs) {
      return new Date(fromMs).toDateString() !== new Date(toMs).toDateString()
    }

    /** Label of an instant: `HH:MM`, prefixed with the date when it is another day. */
    function formatInstant(fromMs, toMs) {
      const clock = formatClock(toMs)
      if (!crossesDay(fromMs, toMs)) return clock
      const d = new Date(toMs)
      const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(d)
      return `${d.getMonth() + 1}-${d.getDate()} ${weekday} ${clock}`
    }

    /** Fill `{name}` placeholders in a dictionary entry. */
    function fill(template, vars) {
      if (vars === undefined) return template
      return String(template).replace(/\{(\w+)\}/g, (whole, name) => (name in vars ? String(vars[name]) : whole))
    }

    /** Look one key up in the active dictionary, falling back to English. */
    function translate(active, key, vars) {
      const dict = DICTS[active] ?? DICTS.en
      const template = dict[key] ?? DICTS.en[key] ?? key
      return fill(template, vars)
    }

    /** Minimal shape check for a Host snapshot. */
    function isSnapshot(value) {
      return value !== null && typeof value === 'object'
        && typeof value.peak === 'boolean'
        && typeof value.boundaryMs === 'number'
        && Number.isFinite(value.boundaryMs)
        && Array.isArray(value.rows)
        && value.rows.length > 0
    }

    /**
     * Delay until the next countdown tick. A tick only has to land exactly on
     * a second boundary, so it always sleeps to the next whole second: the
     * panel then never shows a stale second, and an idle chip still wakes at
     * most once per second, and only while the panel is open.
     */
    function tickDelay() {
      return 1_000 - (Date.now() % 1_000)
    }

    /**
     * Read the Host snapshot once and refresh it when the period changes.
     *
     * The closed chip never polls and never ticks: it re-reads when the period
     * it knows about has ended (once per switch, roughly four times a working
     * day). If that refresh fails it retries with a delay instead of looping.
     * While the popup is open it also refreshes slowly and re-reads on open.
     * @param {boolean} refreshKey - whether the popup is currently open.
     * @returns {{ snapshot: object | undefined, error: string | undefined, retry: () => void }}
     */
    function useSnapshot(refreshKey) {
      const [state, setState] = React.useState({ snapshot: undefined, error: undefined, attempt: 0 })
      const [reload, setReload] = React.useState(0)

      const get = () => fetch(ROUTE, {
        headers: { accept: 'application/json' },
        credentials: 'same-origin',
      }).then((response) => response.json().then((value) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        if (!isSnapshot(value)) throw new Error('invalid snapshot')
        return value
      }))

      // One read per mount, plus a forced re-read when the boundary passes or
      // the panel asks for a fresh value after opening.
      React.useEffect(() => {
        let disposed = false
        get().then((value) => {
          if (!disposed) {
            setState((previous) => ({ snapshot: value, error: undefined, attempt: previous.attempt + 1 }))
          }
        }, (error) => {
          if (disposed) return
          setState((previous) => ({
            snapshot: previous.snapshot,
            error: error?.message ?? String(error),
            attempt: previous.attempt + 1,
          }))
        })
        return () => {
          disposed = true
        }
      }, [reload, refreshKey])

      // The period in force ended: ask the Host for the next one. This is the
      // only wake-up the closed chip performs. After a failed refresh the
      // period is still over, so wait before retrying rather than spinning.
      React.useEffect(() => {
        if (state.snapshot === undefined) return undefined
        const wait = state.snapshot.boundaryMs - Date.now() + 1_000
        const delay = wait > 0 ? wait : RETRY_AFTER_FAILURE_MS
        const timer = window.setTimeout(() => setReload((n) => n + 1), delay)
        return () => window.clearTimeout(timer)
      }, [state.snapshot, state.attempt])

      // While the panel is OPEN, keep the value fresh on a slow interval (but
      // never while it is closed: reopening re-reads anyway).
      React.useEffect(() => {
        if (refreshKey === undefined || refreshKey === false) return undefined
        const timer = window.setInterval(() => setReload((n) => n + 1), RELEASE_MS)
        return () => window.clearInterval(timer)
      }, [refreshKey])

      return { ...state, retry: () => setReload((n) => n + 1) }
    }

    /**
     * A live clock that only runs while `active` is true (i.e. while the
     * popup is open). It sleeps to the next second boundary each time, and
     * stops the moment the popup closes.
     * @param active - whether anything is displayed.
     * @returns the current epoch milliseconds.
     */
    function useNow(active) {
      const [now, setNow] = React.useState(() => Date.now())
      React.useEffect(() => {
        if (!active) return undefined
        setNow(Date.now())
        let timer = window.setTimeout(function tick() {
          setNow(Date.now())
          timer = window.setTimeout(tick, tickDelay())
        }, tickDelay())
        return () => window.clearTimeout(timer)
      }, [active])
      return now
    }

    /** One row of the popup's price table. */
    function priceRow(key, label, value) {
      return h('div', { className: 'dpi-row', key }, h('span', null, label), h('span', null, value))
    }

    /**
     * The status-bar contribution.
     *
     * The chip shows the period only and is static between switches, so an
     * idle conversation page renders nothing on a timer. Clicking it opens the
     * panel, which owns the only countdown clock — that clock stops the moment
     * the panel closes.
     * @param props - slot props; `t` is bound to this plugin's namespace.
     */
    function PeakIndicator(props) {
      const t = props.t
      const [open, setOpen] = React.useState(false)
      const wrapRef = React.useRef(null)
      const { snapshot, error, retry } = useSnapshot(open)
      const now = useNow(open)

      // Closing on an outside click or Escape keeps the panel a popup rather
      // than a state the user has to click again to dismiss.
      React.useEffect(() => {
        if (!open) return undefined
        const onPointer = (event) => {
          if (wrapRef.current !== null && !wrapRef.current.contains(event.target)) setOpen(false)
        }
        const onKey = (event) => {
          if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('mousedown', onPointer)
        document.addEventListener('touchstart', onPointer)
        document.addEventListener('keydown', onKey)
        return () => {
          document.removeEventListener('mousedown', onPointer)
          document.removeEventListener('touchstart', onPointer)
          document.removeEventListener('keydown', onKey)
        }
      }, [open])

      if (snapshot === undefined) {
        return h('span', { className: 'dpi-wrap', 'data-dsh-part': 'peak-indicator' },
          h('button', {
            type: 'button',
            className: 'dpi-chip',
            'data-dsh-part': 'peak-chip',
            title: error === undefined ? t('loading') : t('error', { message: error }),
            onClick: error === undefined ? undefined : retry,
          }, h('span', { className: 'dpi-dot' }), t('loading')))
      }

      const peak = snapshot.peak
      const remaining = Math.max(0, snapshot.boundaryMs - now)
      const boundary = formatInstant(now, snapshot.boundaryMs)

      const chip = h('button', {
        type: 'button',
        className: 'dpi-chip',
        'data-peak': String(peak),
        'data-dsh-part': 'peak-chip',
        'aria-expanded': open ? 'true' : 'false',
        'aria-haspopup': 'dialog',
        title: t('title'),
        onClick: () => setOpen((value) => !value),
      },
        h('span', { className: 'dpi-dot' }),
        h('span', null, peak ? t('peak') : t('offPeak')),
        h('span', { className: 'dpi-sep' }, '·'),
        h('span', null, peak ? t('times', { n: '2' }) : t('halfPrice')),
        h('span', { className: 'dpi-caret', 'aria-hidden': 'true' }, '▾'),
      )

      if (!open) {
        return h('span', { className: 'dpi-wrap', 'data-dsh-part': 'peak-indicator' }, chip)
      }

      const card = h('div', {
        className: 'dpi-card',
        'data-dsh-part': 'peak-card',
        'data-peak': String(peak),
        role: 'dialog',
        'aria-label': t('title'),
      },
        h('div', { className: 'dpi-head' },
          h('span', { className: 'dpi-title' }, t('title')),
          h('span', { className: 'dpi-badge' }, peak ? t('times', { n: '2' }) : t('halfPrice')),
        ),
        h('div', { className: 'dpi-metrics' },
          h('div', { className: 'dpi-metric' },
            h('div', { className: 'dpi-metric-label' }, peak ? t('endsInLabel') : t('startsInLabel')),
            h('div', {
              className: peak ? 'dpi-metric-value dpi-warn' : 'dpi-metric-value',
              'data-dsh-part': 'peak-countdown',
            }, formatDuration(remaining)),
          ),
          h('div', { className: 'dpi-metric' },
            h('div', { className: 'dpi-metric-label' }, peak ? t('endsAtLabel') : t('startsAtLabel')),
            h('div', { className: 'dpi-metric-value' }, boundary),
          ),
        ),
        h('div', { className: 'dpi-line' }, t('rule')),
        h('div', { className: 'dpi-table' },
          h('div', { className: 'dpi-row dpi-row-head', key: 'head' },
            h('span', null, t('priceHead')),
            h('span', null, t('unit')),
          ),
          ...(snapshot.rows ?? []).map((row) => priceRow(
            row.id,
            `${row.label} · ${t(peak ? 'rowPeak' : 'rowOffPeak')}`,
            `¥${row.cacheHit} / ${row.inputMiss} / ${row.output}`,
          )),
          h('div', { className: 'dpi-row dpi-row-head', key: 'cols' },
            h('span', null, t('columns')),
            h('span', null, ''),
          ),
        ),
        h('div', { className: 'dpi-sub' }, t('holidayNote')),
        error === undefined ? null : h('div', { className: 'dpi-sub' }, t('stale', { message: error })),
      )

      return h('span', { className: 'dpi-wrap', ref: wrapRef, 'data-dsh-part': 'peak-indicator' }, chip, card)
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const t = (key, vars) => {
          const locale = ctx.get('locale')
          let active = 'en'
          if (locale !== undefined) {
            try {
              const value = typeof locale.getLocale === 'function' ? locale.getLocale() : locale.getSnapshot?.()
              if (value !== undefined && typeof value.active === 'string') active = value.active
            } catch {
              active = 'en'
            }
          }
          return translate(active, key, vars)
        }

        // Dictionaries first, so the slot callback can render immediately.
        ctx.effect(() => {
          try {
            return ctx.locale.register(NS, DICTS)
          } catch (error) {
            console.error('[dsh-peak-indicator] locale registration failed:', error)
            return NOOP
          }
        }, 'dsh-peak-indicator: dictionaries')

        // Card styles: the package stylesheet service when it exists, else one
        // owned <style> tag.
        ctx.effect(() => {
          const styles = ctx.get('styles')
          if (styles !== undefined && typeof styles.insert === 'function') {
            return styles.insert(CSS)
          }
          if (typeof document === 'undefined') return NOOP
          let tag = document.getElementById(STYLE_ID)
          if (tag === null) {
            tag = document.createElement('style')
            tag.id = STYLE_ID
            tag.textContent = CSS
            document.head.append(tag)
          }
          return () => {
            if (tag !== null && tag !== undefined && tag.isConnected !== false) tag.remove()
          }
        }, 'dsh-peak-indicator: card styles')

        // A FRESH cell id beside the shipped `activity` / `usage` cells: nothing
        // the host renders is replaced, and the chip right-aligns inside its own
        // cell (order 2 = last).
        ctx.slots.inject('conversation.composer.dock', () => {
          try {
            return ctx.slots.register({
              name: 'conversation.composer.dock',
              id: 'peak',
              order: 2,
              label: () => t('title'),
              locale: NS,
              inject: () => ({ t }),
            }, PeakIndicator)
          } catch (error) {
            console.error('[dsh-peak-indicator] status bar registration failed:', error)
            return NOOP
          }
        })
      },
    }
  },
})
