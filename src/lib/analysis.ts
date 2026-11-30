import type { PricePoint } from './checks'
import { SHORT_WINDOW, LONG_WINDOW, BAND, FIT_WINDOW, FORECAST_HORIZON } from '../config'

/** Direction of the short average against the band around the long average. */
export type Trend = 'Upward' | 'Downward' | 'Flat'

export interface ForecastPoint {
  iso: string
  t: number
  v: number
  lower?: number
  upper?: number
}

export interface Analysis {
  rows: PricePoint[]
  latest: number
  latestIso: string
  change: number // percent
  /** 5 day average of the latest closes */
  avgShort: number
  /** 20 day average of the latest closes */
  avgLong: number
  /** upper limit of the band, avgLong × (1 + BAND) */
  bandUpper: number
  /** lower limit of the band, avgLong × (1 − BAND) */
  bandLower: number
  avgPrice: number
  totalChange: number // percent
  maShort: (number | null)[]
  maLong: (number | null)[]
  high: { v: number; iso: string }
  low: { v: number; iso: string }
  first: number
  firstIso: string
  /** Upward: short average above the upper limit. Downward: below the lower limit. Flat: inside the band. */
  trend: Trend
  /** FORECAST_HORIZON points of the last-FIT_WINDOW straight line, dated to the next weekdays */
  forecast: ForecastPoint[]
  /** forecast value on the last forecast day */
  forecastEnd: number
  /** mean absolute percentage error of the same model run FORECAST_HORIZON days back */
  mape: number | null
  mae: number | null
  maxError: number | null
  forecastPct: number
  chg: number[]
  vol: (number | null)[]
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

/** least squares straight line over x = 0..n-1 */
function ols(ys: number[]): { a: number; b: number } {
  const n = ys.length
  const mx = (n - 1) / 2
  const my = mean(ys)
  let num = 0
  let den = 0
  for (let x = 0; x < n; x++) {
    num += (x - mx) * (ys[x] - my)
    den += (x - mx) * (x - mx)
  }
  const b = num / den
  return { a: my - b * mx, b }
}

function ma(xs: number[], w: number): (number | null)[] {
  const out: (number | null)[] = []
  let s = 0
  for (let i = 0; i < xs.length; i++) {
    s += xs[i]
    if (i >= w) s -= xs[i - w]
    out.push(i >= w - 1 ? s / w : null)
  }
  return out
}

/** two sided 95% t critical value, Cornish-Fisher expansion, good to 3 decimals for df >= 10 */
export function tCrit95(df: number): number {
  const z = 1.959964
  const z3 = z ** 3
  const z5 = z ** 5
  return z + (z3 + z) / (4 * df) + (5 * z5 + 16 * z3 + 3 * z) / (96 * df * df)
}

/** next n weekday dates (UTC) after t, as ISO strings */
export function nextWeekdays(t: number, n: number): { iso: string; t: number }[] {
  const out: { iso: string; t: number }[] = []
  let d = t
  while (out.length < n) {
    d += 86400000
    const day = new Date(d).getUTCDay()
    if (day !== 0 && day !== 6) out.push({ iso: new Date(d).toISOString().slice(0, 10), t: d })
  }
  return out
}

/** Upward, Downward, or Flat by the 1 percent band rule */
export function bandTrend(avgShort: number, avgLong: number): Trend {
  if (avgShort > avgLong * (1 + BAND)) return 'Upward'
  if (avgShort < avgLong * (1 - BAND)) return 'Downward'
  return 'Flat'
}

export function analyze(rows: PricePoint[]): Analysis {
  const closes = rows.map((r) => r.price)
  const n = closes.length
  if (n < 2) {
    // degenerate input: the UI should never receive this (import requires 120+)
    const only = closes[0] ?? 0
    const iso = rows[0]?.iso ?? ''
    return {
      rows,
      latest: only,
      latestIso: iso,
      change: 0,
      avgShort: only,
      avgLong: only,
      bandUpper: only * (1 + BAND),
      bandLower: only * (1 - BAND),
      avgPrice: only,
      totalChange: 0,
      maShort: [],
      maLong: [],
      high: { v: only, iso },
      low: { v: only, iso },
      first: only,
      firstIso: iso,
      trend: 'Flat',
      forecast: [],
      forecastEnd: only,
      mape: null,
      mae: null,
      maxError: null,
      forecastPct: 0,
      chg: [0],
      vol: [null],
    }
  }
  const latest = closes[n - 1]
  const prev = closes[n - 2]
  const avgShort = mean(closes.slice(-SHORT_WINDOW))
  const avgLong = mean(closes.slice(-LONG_WINDOW))

  let hiI = 0
  let loI = 0
  for (let i = 0; i < n; i++) {
    if (closes[i] > closes[hiI]) hiI = i
    if (closes[i] < closes[loI]) loI = i
  }

  const trend = bandTrend(avgShort, avgLong)

  // straight line on the last FIT_WINDOW closes, x = 0..FIT_WINDOW-1;
  // the forecast continues at x = FIT_WINDOW..FIT_WINDOW+FORECAST_HORIZON-1,
  // which is day FIT_WINDOW+1..FIT_WINDOW+FORECAST_HORIZON when days are numbered from 1
  const win = closes.slice(-FIT_WINDOW)
  const { a, b } = ols(win)

  let ssRes = 0
  for (let x = 0; x < win.length; x++) {
    const yHat = a + b * x
    ssRes += (win[x] - yHat) ** 2
  }
  const df = Math.max(1, win.length - 2)
  const olsStdErr = Math.sqrt(ssRes / df)
  const mx = (win.length - 1) / 2
  let ssX = 0
  for (let x = 0; x < win.length; x++) ssX += (x - mx) ** 2
  const tCrit = tCrit95(df) // 95% prediction interval

  const lastT = rows[n - 1].t
  const fut = nextWeekdays(lastT, FORECAST_HORIZON)
  const forecast: ForecastPoint[] = fut.map((f, i) => {
    const xVal = win.length + i
    const v = a + b * xVal
    const sePred = olsStdErr * Math.sqrt(1 + 1 / win.length + ((xVal - mx) ** 2) / (ssX || 1))
    const margin = tCrit * sePred
    return {
      ...f,
      v,
      lower: Math.max(0.01, v - margin),
      upper: v + margin,
    }
  })
  const forecastEnd = a + b * (win.length + FORECAST_HORIZON - 1)

  // accuracy: the same fit on the FIT_WINDOW closes before the last
  // FORECAST_HORIZON, compared with the real last FORECAST_HORIZON closes
  let mape: number | null = null
  let mae: number | null = null
  let maxError: number | null = null
  if (n >= FIT_WINDOW + FORECAST_HORIZON) {
    const base = closes.slice(-(FIT_WINDOW + FORECAST_HORIZON), -FORECAST_HORIZON)
    const fit = ols(base)
    const actual = closes.slice(-FORECAST_HORIZON)
    const diffs = actual.map((v, i) => Math.abs(fit.a + fit.b * (FIT_WINDOW + i) - v))
    const errs = actual.map((v, i) => diffs[i] / v)
    mae = mean(diffs)
    maxError = Math.max(...diffs)
    mape = mean(errs) * 100
  }

  const chg = closes.map((v, i) =>
    rows[i].change !== undefined
      ? rows[i].change!
      : i > 0
      ? ((v / closes[i - 1]) - 1) * 100
      : 0,
  )

  const vol = rows.map((r) => (r.vol !== undefined && r.vol > 0 ? r.vol : null))

  return {
    rows,
    latest,
    latestIso: rows[n - 1].iso,
    change: (latest / prev - 1) * 100,
    avgShort,
    avgLong,
    bandUpper: avgLong * (1 + BAND),
    bandLower: avgLong * (1 - BAND),
    avgPrice: mean(closes),
    totalChange: (latest / closes[0] - 1) * 100,
    maShort: ma(closes, SHORT_WINDOW),
    maLong: ma(closes, LONG_WINDOW),
    high: { v: closes[hiI], iso: rows[hiI].iso },
    low: { v: closes[loI], iso: rows[loI].iso },
    first: closes[0],
    firstIso: rows[0].iso,
    trend,
    forecast,
    forecastEnd,
    mape,
    mae,
    maxError,
    forecastPct: latest > 0 ? ((forecastEnd / latest) - 1) * 100 : 0,
    chg,
    vol,
  }
}
