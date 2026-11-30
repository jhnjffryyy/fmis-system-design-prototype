/** Which stock a price file belongs to. The price files have no company
 * name inside them, so the stock code comes from the file name, which the
 * user can correct on the Data Import screen. */

/** company names for the stock codes used in this study */
export const KNOWN_STOCKS: Record<string, string> = {
  DITO: 'DITO CME Holdings Corp.',
  JFC: 'Jollibee Foods Corp.',
}

/** the stock whose financial drivers are recorded in this prototype */
export const DRIVER_STOCK = 'DITO'

/** note shown in place of the drivers for any other stock */
export const noDriversNote = (label: string) =>
  `The drivers in this prototype come from the financial reports of DITO CME only. They are not shown for ${label} because its financial reports were not reviewed in this study.`

const NOT_A_CODE = new Set([
  'TEST', 'DATA', 'DEMO', 'FILE', 'STOCK', 'PRICE', 'PRICES', 'COPY', 'NEW',
  'BAD', 'MISSING', 'REVERSED', 'SHUFFLED', 'TOO', 'HISTORICAL', 'DAILY',
])

/** stock code at the start of a file name, such as JFC in "JFC Historical Data.csv" */
export function detectStock(fileName: string): string {
  const m = /^([A-Za-z]{2,6})(?=[\s_.\-(]|$)/.exec(fileName.trim())
  if (!m) return ''
  const code = m[1].toUpperCase()
  return NOT_A_CODE.has(code) ? '' : code
}

/** keeps letters and digits only, upper case, at most 8 characters */
export const cleanStock = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)

/** label shown on the screens, such as "JFC, Jollibee Foods Corp." */
export function stockLabel(code: string, fileName: string): string {
  if (!code) return `from file ${fileName}`
  const name = KNOWN_STOCKS[code]
  return name ? `${code}, ${name}` : code
}

/** company name for titles; the code alone when the name is not known */
export const stockName = (code: string, fileName: string) =>
  (code && KNOWN_STOCKS[code]) || code || fileName.replace(/\.csv$/i, '')

export const hasDrivers = (code: string) => code === DRIVER_STOCK
