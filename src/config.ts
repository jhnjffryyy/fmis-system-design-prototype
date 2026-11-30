export const SHORT_WINDOW = 5 // 5 day average, one trading week
export const LONG_WINDOW = 20 // 20 day average, about one trading month
export const BAND = 0.01 // 1 percent band around the 20 day average
export const FIT_WINDOW = 60 // closes used for the forecast line, about one quarter
export const FORECAST_HORIZON = 20 // trading days ahead, about one month
export const MIN_RECORDS = 120 // enough data for the averages, the forecast, and the accuracy check
export const MAX_FILE_BYTES = 5 * 1024 * 1024
