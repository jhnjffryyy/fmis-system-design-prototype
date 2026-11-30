import { SHORT_WINDOW, LONG_WINDOW, BAND, FORECAST_HORIZON } from '../config'
import { fmt3 } from './format'

export type Decision = 'SELL' | 'WAIT AND WATCH' | 'HOLD'

/** direction one signal points to; 'none' means no signal */
export type Signal = 'up' | 'down' | 'none'

export interface Condition {
  signal: Signal
  /** short status shown in the chip, e.g. "Points up" */
  label: string
  text: string
}

export interface Recommendation {
  decision: Decision
  conditions: Condition[]
  /** upper and lower limits of the band around the long average */
  upper: number
  lower: number
  /** plain explanation of the result */
  means: string
}

const p3 = fmt3
const BAND_PCT = `${Math.round(BAND * 100)} percent`

export const RULES = [
  {
    decision: 'SELL' as Decision,
    name: 'Sell',
    text: `the ${SHORT_WINDOW} day average is more than ${BAND_PCT} below the ${LONG_WINDOW} day average, and the forecast is lower than the latest price.`,
  },
  {
    decision: 'WAIT AND WATCH' as Decision,
    name: 'Wait and watch',
    text: `the ${SHORT_WINDOW} day average is within ${BAND_PCT} of the ${LONG_WINDOW} day average, or the two signals point in different directions.`,
  },
  {
    decision: 'HOLD' as Decision,
    name: 'Hold',
    text: `the ${SHORT_WINDOW} day average is more than ${BAND_PCT} above the ${LONG_WINDOW} day average, and the forecast is higher than the latest price.`,
  },
]

const LABEL: Record<Signal, string> = {
  up: 'Points up',
  down: 'Points down',
  none: 'No signal',
}

/**
 * The three rules, based on the moving average crossover rule with a band
 * and a forecast check:
 * 1. Sell: short average more than BAND below the long average AND forecast lower than the latest price.
 * 2. Wait and watch: short average within BAND of the long average, OR the two signals disagree.
 * 3. Hold: short average more than BAND above the long average AND forecast higher than the latest price.
 * A value exactly on a band limit counts as inside the band. An equal forecast gives no signal.
 */
export function recommend(input: {
  avgShort: number
  avgLong: number
  forecastEnd: number
  latest: number
}): Recommendation {
  const upper = input.avgLong * (1 + BAND)
  const lower = input.avgLong * (1 - BAND)

  const avgSignal: Signal =
    input.avgShort > upper ? 'up' : input.avgShort < lower ? 'down' : 'none'
  const fcSignal: Signal =
    input.forecastEnd > input.latest ? 'up' : input.forecastEnd < input.latest ? 'down' : 'none'

  let decision: Decision
  if (avgSignal === 'down' && fcSignal === 'down') decision = 'SELL'
  else if (avgSignal === 'up' && fcSignal === 'up') decision = 'HOLD'
  else decision = 'WAIT AND WATCH'

  const avgText =
    avgSignal === 'up'
      ? `${SHORT_WINDOW} day average ${p3(input.avgShort)} is above the upper limit ${p3(upper)} of the ${LONG_WINDOW} day band`
      : avgSignal === 'down'
      ? `${SHORT_WINDOW} day average ${p3(input.avgShort)} is below the lower limit ${p3(lower)} of the ${LONG_WINDOW} day band`
      : `${SHORT_WINDOW} day average ${p3(input.avgShort)} is inside the ${LONG_WINDOW} day band of ${p3(lower)} to ${p3(upper)}`

  const fcText =
    fcSignal === 'up'
      ? `The ${FORECAST_HORIZON} day forecast ${p3(input.forecastEnd)} is higher than the latest price ${p3(input.latest)}`
      : fcSignal === 'down'
      ? `The ${FORECAST_HORIZON} day forecast ${p3(input.forecastEnd)} is lower than the latest price ${p3(input.latest)}`
      : `The ${FORECAST_HORIZON} day forecast ${p3(input.forecastEnd)} is the same as the latest price`

  const means =
    decision === 'SELL'
      ? `The ${SHORT_WINDOW} day average is more than ${BAND_PCT} below the ${LONG_WINDOW} day average and the forecast is lower than the latest price. Both signals point down, so the system advises Sell.`
      : decision === 'HOLD'
      ? `The ${SHORT_WINDOW} day average is more than ${BAND_PCT} above the ${LONG_WINDOW} day average and the forecast is higher than the latest price. Both signals point up, so the system advises Hold.`
      : avgSignal === 'none'
      ? `The ${SHORT_WINDOW} day average is within ${BAND_PCT} of the ${LONG_WINDOW} day average, so the gap is too small to count. The system advises waiting and watching.`
      : 'The moving averages and the forecast point in different directions, so the signals do not agree. The system advises waiting and watching.'

  return {
    decision,
    upper,
    lower,
    means,
    conditions: [
      { signal: avgSignal, label: LABEL[avgSignal], text: avgText },
      { signal: fcSignal, label: LABEL[fcSignal], text: fcText },
    ],
  }
}
