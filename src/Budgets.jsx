import React, { useState } from 'react'
import { EXPENSE_CATS, rp } from './logic'

export default function Budgets({ a, state, dispatch }) {
  const [editing, setEditing] = useState(null)
  const [val, setVal] = useState('')

  const start = (id) => { setEditing(id); setVal(String(state.budgets[id] || '')) }
  const commit = () => { dispatch({ type: 'budget', cat: editing, value: Number(val) || 0 }); setEditing(null) }

  return (
    <>
      <header className="top"><div><small>Total budget bulan ini</small><h1>{rp(a.budgetTotal, true)}</h1></div></header>
      <div className="list">
        {Object.entries(EXPENSE_CATS).map(([id, c]) => {
          const b = state.budgets[id] || 0
          const s = a.byCat[id] || 0
          const pct = b ? s / b : 0
          const tone = !b ? '' : pct > 1 ? 'bad' : pct >= 0.8 ? 'warn' : 'good'
          return (
            <div className="bud" key={id} onClick={() => start(id)}>
              <div className="row">
                <span><span className="dot sm" style={{ background: c.color + '33' }}>{c.icon}</span> <b>{c.label}</b></span>
                <small>{rp(s, true)} / {b ? rp(b, true) : 'atur'}</small>
              </div>
              <div className="track"><i className={tone} style={{ width: Math.min(100, pct * 100) + '%', background: tone ? undefined : 'var(--line)' }} /></div>
            </div>
          )
        })}
      </div>
      {editing && (
        <div className="scrim" onClick={() => setEditing(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="grab" />
            <h2>Budget {EXPENSE_CATS[editing].label}</h2>
            <input className="inp big" autoFocus inputMode="numeric" placeholder="Nominal per bulan (Rp)" value={val}
              onChange={(e) => setVal(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => e.key === 'Enter' && commit()} />
            <button className="btn" onClick={commit}>Simpan</button>
          </div>
        </div>
      )}
    </>
  )
}
