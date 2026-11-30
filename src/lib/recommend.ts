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

export interface Rule {
  decision: Decision
  name: string
  /** when the rule applies */
  text: string
  /** why this pattern leads to this decision */
  why: string
  /** studies the rule is based on, with the paper's reference numbers */
  basis: string
}

const MA_STUDIES = 'Brock, Lakonishok and LeBaron [18]; Murphy [22]'

export const RULES: Rule[] = [
  {
    decision: 'SELL',
    name: 'Sell',
    text: `the ${SHORT_WINDOW} day average is more than ${BAND_PCT} below the ${LONG_WINDOW} day average, and the forecast is lower than the latest price.`,
    why: `The last week of prices is clearly lower than the past month, which crossover studies read as the start of a downtrend. The forecast also points lower, so both signals agree the price is falling. Selling now helps avoid a bigger loss.`,
    basis: `${MA_STUDIES}; Fang and Xu [27]`,
  },
  {
    decision: 'WAIT AND WATCH',
    name: 'Wait and watch',
    text: `the ${SHORT_WINDOW} day average is within ${BAND_PCT} of the ${LONG_WINDOW} day average, or the two signals point in different directions.`,
    why: `A gap smaller than ${BAND_PCT} is too small to trust because it can flip back in a day or two and give a false signal. When the averages and the forecast disagree, neither one is strong enough alone. The system waits until both point the same way.`,
    basis: 'Brock, Lakonishok and LeBaron [18]; Lento and Gradojevic [28]',
  },
  {
    decision: 'HOLD',
    name: 'Hold',
    text: `the ${SHORT_WINDOW} day average is more than ${BAND_PCT} above the ${LONG_WINDOW} day average, and the forecast is higher than the latest price.`,
    why: `The last week of prices is clearly higher than the past month, which crossover studies read as an uptrend. The forecast also points higher, so both signals agree the price is rising. Keeping the shares lets the investor gain from the rise.`,
    basis: `${MA_STUDIES}; Fang and Xu [27]`,
  },
]

/** basis of the fixed settings behind the rules */
export const SETTINGS_BASIS = [
  {
    name: `${SHORT_WINDOW} and ${LONG_WINDOW} day averages`,
    text: `${SHORT_WINDOW} trading days is one week and ${LONG_WINDOW} is about one trading month. This short pair is commonly used for short term trading, and retail investors most often use a 21 day average to decide when to enter and exit a trade.`,
    basis: 'Murphy [22]; Alvior [29]',
  },
  {
    name: `${BAND_PCT} band`,
    text: `A signal only counts when the ${SHORT_WINDOW} day average is more than ${BAND_PCT} away from the ${LONG_WINDOW} day average. This filters out small gaps that keep flipping and give false signals.`,
    basis: 'Brock, Lakonishok and LeBaron [18]; Lee Yong Ming and Jais [23]; Alesmaiel, Fifield and Hof [24]',
  },
  {
    name: `${FORECAST_HORIZON} day forecast check`,
    text: `The trend line forecast is used as a second signal. Studies found that combining moving average rules with a forecast or with other signals works better than one signal alone.`,
    basis: 'Fang and Xu [27]; Lento and Gradojevic [28]',
  },
]

export const ruleFor = (d: Decision): Rule => RULES.find((r) => r.decision === d)!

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
