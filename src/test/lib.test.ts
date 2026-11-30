import { describe, expect, it } from 'vitest'
import { parseCsv } from '../lib/csv'
import { checkFile, checkFileSize } from '../lib/checks'
import { analyze } from '../lib/analysis'
import { recommend, RULES, SETTINGS_BASIS, ruleFor } from '../lib/recommend'
import { detectStock, stockLabel, cleanStock, hasDrivers } from '../lib/stocks'
import { fmtPct, fmtPctAbs, fmt3 } from '../lib/format'
import { nearestEarlierIso, pageCount } from '../lib/paginate'
import { limitations } from '../data/drivers'
import { MAX_FILE_BYTES, FORECAST_HORIZON } from '../config'
import bundledCsv from '../data/prices/DITO-Historical-Data.csv?raw'
import demoErrorsCsv from '../data/demo/DITO-demo-with-errors.csv?raw'

describe('parseCsv', () => {
  it('parses quoted fields, maps by header name, tolerates CRLF and BOM', () => {
    const csv = '﻿"Date","Price"\r\n"01/03/2023","2.81"\r\n"01/04/2023","2.90"'
    const { headers, records } = parseCsv(csv)
    expect(headers).toEqual(['Date', 'Price'])
    expect(records).toEqual([
      ['01/03/2023', '2.81'],
      ['01/04/2023', '2.90'],
    ])
  })
})

describe('checkFile', () => {
  it('clean bundled file passes all checks', () => {
    const r = checkFile(bundledCsv)
    expect(r.ok).toBe(true)
    expect(r.problems).toEqual([])
    expect(r.records).toBe(930)
    expect(r.firstDate).toBe('2023-01-03')
    expect(r.lastDate).toBe('2026-10-21')
    expect(r.rows).toHaveLength(930)
    // sorted ascending
    expect(r.rows[0].iso).toBe('2023-01-03')
    expect(r.rows[929].iso).toBe('2026-10-21')
  })

  it('demo error file reports the 4 planted problems plus the 120 rule', () => {
    const r = checkFile(demoErrorsCsv)
    expect(r.ok).toBe(false)
    expect(r.problems).toEqual([
      { row: 4, message: 'Row 4: price is empty' },
      { row: 8, message: 'Row 8: date is repeated' },
      { row: 13, message: 'Row 13: date is out of order' },
      { row: 18, message: 'Row 18: price is zero' },
      { row: 0, message: 'File needs at least 120 records. Found 23.' },
    ])
  })

  const csvOf = (rows: [string, string][]) =>
    ['"Date","Price"', ...rows.map(([d, p]) => `"${d}","${p}"`)].join('\n')

  it('flags a negative price as below zero', () => {
    const r = checkFile(csvOf([['01/03/2023', '2.00'], ['01/04/2023', '-0.50']]))
    expect(r.problems.filter((p) => p.row > 0)).toEqual([
      { row: 2, message: 'Row 2: price is below zero' },
    ])
  })

  it('flags a non-numeric price as empty', () => {
    const r = checkFile(csvOf([['01/03/2023', 'abc']]))
    expect(r.problems.filter((p) => p.row > 0)).toEqual([
      { row: 1, message: 'Row 1: price is empty' },
    ])
  })

  it('flags an unparseable date with the accepted formats', () => {
    const r = checkFile(csvOf([['not a date', '1.00']]))
    expect(r.problems.filter((p) => p.row > 0)).toEqual([
      { row: 1, message: 'Row 1: date is not valid. Use MM/DD/YYYY or YYYY-MM-DD.' },
    ])
  })

  it('flags an impossible calendar date', () => {
    expect(
      checkFile(csvOf([['02/31/2026', '1.00']])).problems.filter((p) => p.row > 0),
    ).toEqual([
      { row: 1, message: 'Row 1: date is not valid. Use MM/DD/YYYY or YYYY-MM-DD.' },
    ])
    expect(
      checkFile(csvOf([['2026-02-30', '1.00']])).problems.filter((p) => p.row > 0),
    ).toEqual([
      { row: 1, message: 'Row 1: date is not valid. Use MM/DD/YYYY or YYYY-MM-DD.' },
    ])
    // real leap day is still accepted
    expect(
      checkFile(csvOf([['02/29/2024', '1.00']])).problems.filter((p) => p.row > 0),
    ).toEqual([])
  })

  it('accepts a consistently ascending file', () => {
    const r = checkFile(
      csvOf([['01/03/2023', '1.00'], ['01/04/2023', '1.10'], ['01/05/2023', '1.20']]),
    )
    expect(r.problems.filter((p) => p.row > 0)).toEqual([])
  })

  it('accepts a consistently descending file', () => {
    const r = checkFile(
      csvOf([['01/05/2023', '1.20'], ['01/04/2023', '1.10'], ['01/03/2023', '1.00']]),
    )
    expect(r.problems.filter((p) => p.row > 0)).toEqual([])
  })

  it('flags a direction break, flagging the later row', () => {
    const r = checkFile(
      csvOf([
        ['01/05/2023', '1.20'],
        ['01/04/2023', '1.10'],
        ['01/06/2023', '1.30'],
      ]),
    )
    expect(r.problems.filter((p) => p.row > 0)).toEqual([
      { row: 3, message: 'Row 3: date is out of order' },
    ])
  })

  it('reports a duplicate only as repeated, not out of order', () => {
    const r = checkFile(
      csvOf([
        ['01/03/2023', '1.00'],
        ['01/04/2023', '1.10'],
        ['01/04/2023', '1.10'],
        ['01/05/2023', '1.20'],
      ]),
    )
    expect(r.problems.filter((p) => p.row > 0)).toEqual([
      { row: 3, message: 'Row 3: date is repeated' },
    ])
  })

  it('always reports the 120 record rule, even with other problems', () => {
    const r = checkFile(csvOf([['01/03/2023', ''], ['01/04/2023', '1.00']]))
    expect(r.ok).toBe(false)
    expect(r.problems).toEqual([
      { row: 1, message: 'Row 1: price is empty' },
      { row: 0, message: 'File needs at least 120 records. Found 2.' },
    ])
  })

  it('rejects a clean file with fewer than 120 records', () => {
    const rows: [string, string][] = Array.from({ length: 119 }, (_, i) => {
      const d = new Date(Date.UTC(2023, 0, 3) + i * 86400000)
      return [d.toISOString().slice(0, 10), '1.50']
    })
    const r = checkFile(csvOf(rows))
    expect(r.ok).toBe(false)
    expect(r.problems).toEqual([
      { row: 0, message: 'File needs at least 120 records. Found 119.' },
    ])
  })

  it('accepts a clean file with 120 records', () => {
    const rows: [string, string][] = Array.from({ length: 120 }, (_, i) => {
      const d = new Date(Date.UTC(2023, 0, 3) + i * 86400000)
      return [d.toISOString().slice(0, 10), '1.50']
    })
    expect(checkFile(csvOf(rows)).ok).toBe(true)
  })

  it('names the missing Price column', () => {
    const r = checkFile('"Date","Foo"\n"01/03/2023","1"')
    expect(r.problems).toEqual([
      {
        row: 0,
        message: 'File is missing the Price column. Add a column named Price and upload again.',
      },
    ])
  })

  it('reports each missing required column', () => {
    const r = checkFile('"Foo","Bar"\n"x","1"')
    expect(r.problems).toEqual([
      {
        row: 0,
        message: 'File is missing the Date column. Add a column named Date and upload again.',
      },
      {
        row: 0,
        message: 'File is missing the Price column. Add a column named Price and upload again.',
      },
    ])
  })

  it('keeps a blank volume as undefined and parses K, M, B suffixes', () => {
    const csv = [
      '"Date","Price","Vol."',
      '"01/03/2023","1.00",""',
      '"01/04/2023","1.10","2.5M"',
      '"01/05/2023","1.20","300K"',
      '"01/06/2023","1.30","1.2B"',
    ].join('\n')
    const r = checkFile(csv)
    expect(r.rows[0].vol).toBeUndefined()
    expect(r.rows[1].vol).toBe(2.5)
    expect(r.rows[2].vol).toBe(0.3)
    expect(r.rows[3].vol).toBe(1200)
  })

  it('reversed bundled file still passes and gives identical analysis', () => {
    const lines = bundledCsv.trim().split('\n')
    const reversed = [lines[0], ...lines.slice(1).reverse()].join('\n')
    const r = checkFile(reversed)
    expect(r.ok).toBe(true)
    expect(analyze(r.rows)).toEqual(analyze(checkFile(bundledCsv).rows))
  })

  it('shuffled file fails with an out of order problem', () => {
    const lines = bundledCsv.trim().split('\n')
    const data = lines.slice(1)
    // deterministic shuffle (LCG)
    let seed = 42
    const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
    for (let i = data.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[data[i], data[j]] = [data[j], data[i]]
    }
    const r = checkFile([lines[0], ...data].join('\n'))
    expect(r.ok).toBe(false)
    expect(r.problems.some((p) => p.message.includes('out of order'))).toBe(true)
  })
})

describe('checkFileSize', () => {
  it('refuses files over 5 MB', () => {
    expect(checkFileSize(MAX_FILE_BYTES + 1)).toBe(
      'File is larger than 5 MB. Choose a smaller CSV file.',
    )
    expect(checkFileSize(MAX_FILE_BYTES)).toBeNull()
    expect(checkFileSize(1024)).toBeNull()
  })
})

describe('analyze', () => {
  const rows = checkFile(bundledCsv).rows
  const a = analyze(rows)

  it('matches the shared reference values', () => {
    expect(rows).toHaveLength(930)
    expect(a.latest).toBe(0.59)
    expect(a.latestIso).toBe('2026-10-21')
    expect(a.change.toFixed(2)).toBe('0.00')
    expect(a.avgShort.toFixed(3)).toBe('0.590')
    expect(a.avgLong.toFixed(4)).toBe('0.5815')
    expect(a.bandUpper.toFixed(4)).toBe('0.5873')
    expect(a.bandLower.toFixed(4)).toBe('0.5757')
    expect(a.avgPrice.toFixed(2)).toBe('1.71')
    expect(a.high).toEqual({ v: 3.69, iso: '2023-10-19' })
    expect(a.low).toEqual({ v: 0.54, iso: '2026-10-08' })
    expect(a.first).toBe(2.81)
    expect(a.firstIso).toBe('2023-01-03')
    expect(a.totalChange.toFixed(1)).toBe('-79.0')
    // 5 day average is just above the upper limit of the band
    expect(a.trend).toBe('Upward')
    expect(a.forecastEnd.toFixed(4)).toBe('0.4730')
    expect(a.forecastPct.toFixed(2)).toBe('-19.84')
    // accuracy check on Sep 24 to Oct 21, 2026
    expect(a.mae!.toFixed(4)).toBe('0.0386')
    expect(a.maxError!.toFixed(4)).toBe('0.0788')
    expect(a.mape!.toFixed(2)).toBe('6.75')
    expect(recommend(a).decision).toBe('WAIT AND WATCH')
  })

  it('cut off at May 8, 2026 gives Hold, as in Table XII', () => {
    const cut = analyze(rows.filter((r) => r.iso <= '2026-05-08'))
    expect(cut.rows).toHaveLength(816)
    expect(cut.latest).toBe(0.93)
    expect(cut.avgShort.toFixed(3)).toBe('0.942')
    expect(cut.avgLong.toFixed(3)).toBe('0.891')
    expect(cut.bandUpper.toFixed(3)).toBe('0.900')
    expect(cut.forecastEnd.toFixed(3)).toBe('0.998')
    expect(recommend(cut).decision).toBe('HOLD')
  })

  it('cut off at Sep 30, 2026 gives Sell, as in Table XII', () => {
    const cut = analyze(rows.filter((r) => r.iso <= '2026-09-30'))
    expect(cut.rows).toHaveLength(915)
    expect(cut.latest).toBe(0.6)
    expect(cut.avgShort.toFixed(3)).toBe('0.604')
    expect(cut.avgLong.toFixed(4)).toBe('0.6335')
    expect(cut.bandLower.toFixed(3)).toBe('0.627')
    expect(cut.forecastEnd.toFixed(3)).toBe('0.543')
    expect(recommend(cut).decision).toBe('SELL')
  })

  it('produces a 20 point forecast on the next weekdays', () => {
    expect(a.forecast).toHaveLength(FORECAST_HORIZON)
    expect(a.forecast[FORECAST_HORIZON - 1].v).toBeCloseTo(a.forecastEnd, 10)
    for (let i = 0; i < a.forecast.length; i++) {
      const f = a.forecast[i]
      expect(f.upper!).toBeGreaterThanOrEqual(f.v)
      expect(f.lower!).toBeLessThanOrEqual(f.v)
      if (i > 0) {
        const prevSpread = a.forecast[i - 1].upper! - a.forecast[i - 1].lower!
        const currSpread = f.upper! - f.lower!
        expect(currSpread).toBeGreaterThanOrEqual(prevSpread)
      }
    }
    for (const f of a.forecast) {
      const d = new Date(f.t).getUTCDay()
      expect(d).not.toBe(0)
      expect(d).not.toBe(6)
    }
  })

  it('keeps blank volume as null', () => {
    const csv = [
      '"Date","Price","Vol."',
      '"01/03/2023","1.00",""',
      '"01/04/2023","1.10","2.5M"',
      '"01/05/2023","1.20",""',
    ].join('\n')
    const r = checkFile(csv)
    const res = analyze(r.rows)
    expect(res.vol).toEqual([null, 2.5, null])
  })
})

describe('analyze guard', () => {
  it('does not crash on 0 or 1 rows', () => {
    const empty = analyze([])
    expect(empty.latest).toBe(0)
    expect(empty.forecast).toEqual([])
    const one = analyze([{ iso: '2023-01-03', t: Date.UTC(2023, 0, 3), price: 2.81 }])
    expect(one.latest).toBe(2.81)
    expect(one.mape).toBeNull()
  })
})

describe('recommend', () => {
  const a = analyze(checkFile(bundledCsv).rows)
  it('WAIT AND WATCH on the bundled data, since the signals disagree', () => {
    const rec = recommend(a)
    expect(rec.decision).toBe('WAIT AND WATCH')
    expect(rec.conditions.map((c) => c.signal)).toEqual(['up', 'down'])
    expect(fmt3(a.avgLong)).toBe('0.582')
    expect(rec.conditions[0].text).toBe('5 day average 0.590 is above the upper limit 0.587 of the 20 day band')
    expect(rec.upper.toFixed(3)).toBe('0.587')
    expect(rec.lower.toFixed(3)).toBe('0.576')
  })

  it('SELL when the 5 day average is more than 1 percent below and the forecast is lower', () => {
    expect(
      recommend({ avgShort: 0.6, avgLong: 0.7, forecastEnd: 0.5, latest: 0.6 }).decision,
    ).toBe('SELL')
  })

  it('HOLD when the 5 day average is more than 1 percent above and the forecast is higher', () => {
    expect(
      recommend({ avgShort: 0.9, avgLong: 0.6, forecastEnd: 1.2, latest: 0.8 }).decision,
    ).toBe('HOLD')
  })

  it('WAIT AND WATCH when the two signals point in different directions', () => {
    expect(
      recommend({ avgShort: 0.5, avgLong: 0.7, forecastEnd: 1.0, latest: 0.8 }).decision,
    ).toBe('WAIT AND WATCH')
    expect(
      recommend({ avgShort: 0.9, avgLong: 0.7, forecastEnd: 0.4, latest: 0.8 }).decision,
    ).toBe('WAIT AND WATCH')
  })

  it('WAIT AND WATCH when the 5 day average is inside the 1 percent band', () => {
    // 0.5 percent below and 0.5 percent above: inside the band, even with a matching forecast
    const below = recommend({ avgShort: 0.995, avgLong: 1, forecastEnd: 0.5, latest: 0.9 })
    expect(below.decision).toBe('WAIT AND WATCH')
    expect(below.conditions[0].signal).toBe('none')
    expect(
      recommend({ avgShort: 1.005, avgLong: 1, forecastEnd: 1.5, latest: 0.9 }).decision,
    ).toBe('WAIT AND WATCH')
  })

  it('a value exactly on a band limit counts as inside the band', () => {
    expect(
      recommend({ avgShort: 1.01, avgLong: 1, forecastEnd: 1.5, latest: 0.9 }).decision,
    ).toBe('WAIT AND WATCH')
    expect(
      recommend({ avgShort: 0.99, avgLong: 1, forecastEnd: 0.5, latest: 0.9 }).decision,
    ).toBe('WAIT AND WATCH')
  })

  it('an equal forecast gives no signal', () => {
    const rec = recommend({ avgShort: 0.6, avgLong: 0.7, forecastEnd: 0.8, latest: 0.8 })
    expect(rec.decision).toBe('WAIT AND WATCH')
    expect(rec.conditions[1].signal).toBe('none')
  })
})

describe('fmtPct', () => {
  it('shows a sign and 2 decimals, no sign on zero', () => {
    expect(fmtPct(0)).toBe('0.00%')
    expect(fmtPct(-1.666)).toBe('-1.67%')
    expect(fmtPct(2)).toBe('+2.00%')
  })
})

describe('new Phase 3 helpers', () => {
  it('fmtPctAbs renders magnitude with 2 decimals and no sign', () => {
    expect(fmtPctAbs(10.54)).toBe('10.54%')
    expect(fmtPctAbs(0)).toBe('0.00%')
  })

  it('nearestEarlierIso finds exact, earlier, and none', () => {
    const isos = ['2026-10-15', '2026-10-16', '2026-10-19', '2026-10-21']
    expect(nearestEarlierIso(isos, '2026-10-16')).toBe('2026-10-16')
    expect(nearestEarlierIso(isos, '2026-10-18')).toBe('2026-10-16')
    expect(nearestEarlierIso(isos, '2026-10-01')).toBeNull()
    expect(nearestEarlierIso(isos, '2026-12-01')).toBe('2026-10-21')
  })

  it('pageCount never returns below 1', () => {
    expect(pageCount(0, 25)).toBe(1)
    expect(pageCount(930, 25)).toBe(38)
  })

  it('limitations fills the live first and last dates', () => {
    const lines = limitations('2023-01-03', '2026-10-21')
    expect(lines).toHaveLength(7)
    expect(lines[0]).toBe('Public data from Investing.com.')
    expect(lines[1]).toBe(
      'Daily prices from Jan 3, 2023 to Oct 21, 2026 of the loaded file only.',
    )
    expect(lines[2]).toBe('Forecast covers the next 20 trading days only.')
    expect(lines[4]).toBe(
      'The recommendation follows fixed rules based on published studies and is not professional financial advice.',
    )
    expect(lines[6]).toBe(
      'The system cannot confirm that prices match the source unless they are compared with it.',
    )
  })
})
describe('rule basis', () => {
  it('every rule has a reason and a basis, in Sell, Wait and watch, Hold order', () => {
    expect(RULES.map((r) => r.decision)).toEqual(['SELL', 'WAIT AND WATCH', 'HOLD'])
    for (const r of RULES) {
      expect(r.why.length).toBeGreaterThan(40)
      expect(r.basis).toMatch(/\[\d+\]/)
    }
    expect(ruleFor('SELL').basis).toBe('Brock, Lakonishok and LeBaron [18]; Murphy [22]; Fang and Xu [27]')
    expect(ruleFor('HOLD').basis).toBe(ruleFor('SELL').basis)
    expect(ruleFor('WAIT AND WATCH').basis).toBe('Brock, Lakonishok and LeBaron [18]; Lento and Gradojevic [28]')
  })

  it('settings basis covers the windows, the band and the forecast check', () => {
    expect(SETTINGS_BASIS.map((s) => s.name)).toEqual([
      '5 and 20 day averages',
      '1 percent band',
      '20 day forecast check',
    ])
    expect(SETTINGS_BASIS.map((s) => s.basis)).toEqual([
      'Murphy [22]; Alvior [29]',
      'Brock, Lakonishok and LeBaron [18]; Lee Yong Ming and Jais [23]; Alesmaiel, Fifield and Hof [24]',
      'Fang and Xu [27]; Lento and Gradojevic [28]',
    ])
  })

  it('no rule text uses parentheses or em dashes', () => {
    const all = [...RULES.flatMap((r) => [r.text, r.why, r.basis]), ...SETTINGS_BASIS.flatMap((s) => [s.text, s.basis])]
    for (const t of all) expect(t).not.toMatch(/[()—]/)
  })
})

describe('stock code', () => {
  it('reads the stock code from Investing.com style file names', () => {
    expect(detectStock('JFC Historical Data.csv')).toBe('JFC')
    expect(detectStock('JFC Stock Price History.csv')).toBe('JFC')
    expect(detectStock('DITO_Historical_Data_5.csv')).toBe('DITO')
    expect(detectStock('DITO Historical Data (4).csv')).toBe('DITO')
    expect(detectStock('DITO-test-HOLD.csv')).toBe('DITO')
    expect(detectStock('test-hold.csv')).toBe('')
    expect(detectStock('prices.csv')).toBe('')
  })

  it('labels known and unknown stocks', () => {
    expect(stockLabel('JFC', 'x.csv')).toBe('JFC, Jollibee Foods Corp.')
    expect(stockLabel('DITO', 'x.csv')).toBe('DITO, DITO CME Holdings Corp.')
    expect(stockLabel('ALI', 'x.csv')).toBe('ALI')
    expect(stockLabel('', 'prices.csv')).toBe('from file prices.csv')
    expect(cleanStock(' jfc-1 ')).toBe('JFC1')
    expect(hasDrivers('DITO')).toBe(true)
    expect(hasDrivers('JFC')).toBe(false)
  })

  it('reads prices of 1,000 and up written with a comma', () => {
    const head = '"Date","Price","Open","High","Low","Vol.","Change %"'
    const rows = Array.from({ length: 130 }, (_, i) => {
      const d = new Date(Date.UTC(2026, 0, 1) + i * 86400000)
      const mm = String(d.getUTCMonth() + 1).padStart(2, '0')
      const dd = String(d.getUTCDate()).padStart(2, '0')
      return `"${mm}/${dd}/2026","1,2${String(i % 100).padStart(2, '0')}.50","1,200.00","1,300.00","1,100.00","390.62K","0.10%"`
    }).reverse()
    const res = checkFile([head, ...rows].join('\n'))
    expect(res.ok).toBe(true)
    expect(res.rows[0].price).toBe(1200.5)
    expect(res.rows[0].open).toBe(1200)
    expect(res.rows[0].vol).toBeCloseTo(0.39062, 5)
  })
})
