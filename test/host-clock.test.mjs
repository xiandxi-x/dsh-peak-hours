import assert from 'node:assert/strict'
import test from 'node:test'
import { periodAt, ROUTE, snapshotAt } from '../packages/dsh-peak-host/index.js'

const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000
const beijing = (localTime) => Date.parse(`${localTime}+08:00`)
const formatBeijing = (ms) => new Date(ms + BEIJING_OFFSET_MS).toISOString().slice(0, 16).replace('T', ' ')

test('mounts only its own status route', () => {
  assert.equal(ROUTE, '/plugins/dsh-peak-host/status')
})

test('peak windows, boundaries, weekends and holidays', () => {
  const cases = [
    // [Beijing local time, peak?, next boundary in Beijing time]
    ['2026-10-19T08:59:59', false, '2026-10-19 09:00'],
    ['2026-10-19T09:00:00', true, '2026-10-19 12:00'],
    ['2026-10-19T11:59:59', true, '2026-10-19 12:00'],
    ['2026-10-19T12:00:00', false, '2026-10-19 14:00'],
    ['2026-10-19T13:59:59', false, '2026-10-19 14:00'],
    ['2026-10-19T14:00:00', true, '2026-10-19 18:00'],
    ['2026-10-19T17:59:59', true, '2026-10-19 18:00'],
    ['2026-10-19T18:00:00', false, '2026-10-20 09:00'],
    ['2026-10-20T08:30:00', false, '2026-10-20 09:00'],
    ['2026-10-23T19:00:00', false, '2026-10-26 09:00'], // Friday evening → Monday
    ['2026-10-24T10:00:00', false, '2026-10-26 09:00'], // Saturday
    ['2026-10-25T10:00:00', false, '2026-10-26 09:00'], // Sunday
    ['2026-10-01T10:00:00', false, '2026-10-08 09:00'], // National Day
    ['2026-10-07T23:00:00', false, '2026-10-08 09:00'], // last holiday evening
    ['2026-10-08T09:00:00', true, '2026-10-08 12:00'], // first day back
    ['2026-09-25T10:00:00', false, '2026-09-28 09:00'], // Mid–Autumn (Friday)
    ['2026-02-20T10:00:00', false, '2026-02-24 09:00'], // Spring Festival (Friday)
    ['2026-01-02T10:30:00', false, '2026-01-05 09:00'], // New Year holiday (Friday)
    ['2026-12-25T10:00:00', true, '2026-12-25 12:00'], // ordinary Friday
  ]

  for (const [localTime, peak, boundary] of cases) {
    const ms = beijing(localTime)
    const period = periodAt(ms)
    assert.equal(period.peak, peak, `${localTime} should ${peak ? '' : 'not '}be peak`)
    assert.equal(formatBeijing(period.boundaryMs), boundary, `${localTime} boundary`)
    assert.ok(period.boundaryMs > ms, `${localTime} boundary must be in the future`)
    assert.equal(period.boundaryMs % 60_000, 0, `${localTime} boundary should land on a whole minute`)
    assert.equal(Math.floor(period.boundaryMs / 60_000), period.boundaryMs / 60_000)
  }
})

test('sub-minute input does not shift the boundary', () => {
  const at = beijing('2026-10-19T11:59:59') + 999
  const period = periodAt(at)
  assert.equal(period.peak, true)
  assert.equal(formatBeijing(period.boundaryMs), '2026-10-19 12:00')
})

test('years outside the holiday table fall back to ordinary weekdays', () => {
  // 2027-01-04 is a Monday. With no 2027 holiday data, weekday rules apply.
  const period = periodAt(beijing('2027-01-04T10:00:00'))
  assert.equal(period.peak, true)
  assert.equal(formatBeijing(period.boundaryMs), '2027-01-04 12:00')
  const weekend = periodAt(beijing('2027-01-02T10:00:00'))
  assert.equal(weekend.peak, false)
  assert.equal(formatBeijing(weekend.boundaryMs), '2027-01-04 09:00')
})

test('snapshot exposes the current period and only that column of prices', () => {
  const peakMs = beijing('2026-10-19T10:00:00')
  const peak = snapshotAt(peakMs)
  assert.equal(peak.source, 'dsh-peak-host')
  assert.equal(peak.peak, true)
  assert.equal(peak.date, '2026-10-19')
  assert.equal(peak.nowMs, peakMs)
  assert.equal(peak.boundaryInMs, 2 * 60 * 60 * 1000)
  assert.equal(peak.boundaryMs, beijing('2026-10-19T12:00:00'))
  assert.deepEqual(peak.windows, [{ from: 540, to: 720 }, { from: 840, to: 1080 }])
  assert.deepEqual(peak.rows, [
    { id: 'deepseek-flash', label: 'V4.1-Flash', cacheHit: 0.04, inputMiss: 2, output: 8 },
    { id: 'deepseek-v4-pro', label: 'V4-Pro', cacheHit: 0.3, inputMiss: 9, output: 27 },
  ])

  const offPeak = snapshotAt(beijing('2026-10-19T12:30:00'))
  assert.equal(offPeak.peak, false)
  assert.equal(offPeak.boundaryInMs, 90 * 60 * 1000)
  assert.deepEqual(offPeak.rows, [
    { id: 'deepseek-flash', label: 'V4.1-Flash', cacheHit: 0.02, inputMiss: 1, output: 4 },
    { id: 'deepseek-v4-pro', label: 'V4-Pro', cacheHit: 0.15, inputMiss: 4.5, output: 13.5 },
  ])
})
