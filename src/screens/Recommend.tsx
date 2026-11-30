import { useStore, useAnalysis } from '../store'
import { DRIVERS, OUTSIDE_FACTORS, DISCLAIMER } from '../data/drivers'
import { Shell, ScreenTitle, Tag, SignalCheck, EmptyState, StockChip } from '../components/Shell'
import { hasDrivers, stockLabel, noDriversNote } from '../lib/stocks'
import { RULES, SETTINGS_BASIS, ruleFor } from '../lib/recommend'
import { fmt3 } from '../lib/format'
import { LONG_WINDOW } from '../config'
import type { Route } from '../router'

const OPTS = ['SELL', 'WAIT AND WATCH', 'HOLD'] as const

export function Recommend({ navigate }: { navigate: (r: Route) => void }) {
  const { state, dispatch } = useStore()
  const { a, rec } = useAnalysis()
  if (!a || !rec || !state.dataset) {
    return (
      <Shell
        session={state.session}
        route="recommendation"
        onLogout={() => dispatch({ type: 'logout' })}
      >
        <EmptyState navigate={navigate} />
      </Shell>
    )
  }
  const cls = rec.decision === 'SELL' ? 'sell' : rec.decision === 'HOLD' ? 'hold' : 'wait'
  const drivers = hasDrivers(state.dataset.stock)
  const noDrivers =
    noDriversNote(stockLabel(state.dataset.stock, state.dataset.fileName)) +
    ' The trend, forecast and recommendation use only the prices in the loaded file.'

  return (
    <Shell
      session={state.session}
      route="recommendation"
      onLogout={() => dispatch({ type: 'logout' })}
    >
      <ScreenTitle title="Recommendation and Drivers">
        <Tag kind="greentag" text="Prescriptive" />
        <span className="q">What should we do?</span>
        <StockChip code={state.dataset.stock} fileName={state.dataset.fileName} />
      </ScreenTitle>

      <div className={`card big-decision ${cls}`}>
        <div className="label">System recommendation</div>
        <div className="word">{rec.decision}</div>
      </div>
      <div className="opts" role="group" aria-label="Possible recommendations">
        {OPTS.map((d) => {
          const c = d === 'SELL' ? 'sell' : d === 'HOLD' ? 'hold' : 'wait'
          return (
            <span
              key={d}
              className={`seg ${c}${rec.decision === d ? ' active' : ''}`}
            >
              {d === 'SELL' ? 'Sell' : d === 'HOLD' ? 'Hold' : 'Wait and watch'}
            </span>
          )
        })}
      </div>

      <div className="f8-cols">
        <div className="card">
          <h5>Why</h5>
          {rec.conditions.map((c) => (
            <SignalCheck key={c.text} c={c} />
          ))}
          <div className="means">
            {LONG_WINDOW} day band: {fmt3(rec.lower)} to {fmt3(rec.upper)}
          </div>
          <div className="means">
            <b>What this means:</b> {rec.means}
          </div>
          <div className="means">
            <b>Basis:</b> {ruleFor(rec.decision).basis}
          </div>
        </div>
        <div className="card">
          <h5>Drivers</h5>
          {drivers ? (
            <ol className="drivers ledger">
              {DRIVERS.map((d, i) => (
                <li key={d}>
                  <span className="idx">{i + 1}</span>
                  <span>{d}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="drivers-none">{noDrivers}</p>
          )}
        </div>
      </div>

      <h5 className="section-label">The three rules and their basis</h5>
      <div className="rule-grid">
        {RULES.map((r) => {
          const c = r.decision === 'SELL' ? 'sell' : r.decision === 'HOLD' ? 'hold' : 'wait'
          const active = r.decision === rec.decision
          return (
            <div key={r.name} className={`card rule-card ${c}${active ? ' active' : ''}`}>
              <div className="rule-head">
                <span className="rule-name">{r.name}</span>
                {active && <span className={`tag ${c}`}>Current result</span>}
              </div>
              <div className="rule-row">
                <b>When:</b> {r.text.charAt(0).toUpperCase() + r.text.slice(1)}
              </div>
              <div className="rule-row">
                <b>Why:</b> {r.why}
              </div>
              <div className="rule-row basis">
                <b>Basis:</b> {r.basis}
              </div>
            </div>
          )
        })}
      </div>

      <div className="card rules-box">
        <b>Basis of the settings</b>
        <ul className="settings-basis">
          {SETTINGS_BASIS.map((s) => (
            <li key={s.name}>
              <b>{s.name}:</b> {s.text} <span className="cite">Basis: {s.basis}</span>
            </li>
          ))}
        </ul>
      </div>

      {drivers && <div className="note-row outside">
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11 v6 M12 7 v.5" />
        </svg>
        <span><b>Outside factors, notes only:</b>{OUTSIDE_FACTORS.slice('Outside factors, notes only:'.length)}</span>
      </div>}

      <div className="row-between">
        <span className="disclaimer">{DISCLAIMER}</span>
        <button className="btn primary" onClick={() => navigate('report')}>View report →</button>
      </div>
    </Shell>
  )
}
