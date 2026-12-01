import React, { useState } from 'react'
import { rp } from './logic'
import { Ring } from './ui'

const ICONS = ['🎯', '🛟', '🏝️', '💻', '🏠', '🚗', '📱', '🎓']

export default function Goals({ state, dispatch }) {
  const [form, setForm] = useState(null)
  const [fund, setFund] = useState(null)
  const [amt, setAmt] = useState('')

  const addGoal = () => {
    if (!form.name.trim() || !(Number(form.target) > 0)) return
    dispatch({ type: 'goal-add', goal: { name: form.name.trim(), icon: form.icon, target: Number(form.target) } })
    setForm(null)
  }
  const doFund = (sign) => {
    const n = Number(amt)
    if (n > 0) dispatch({ type: 'goal-fund', id: fund, amount: sign * n })
    setFund(null); setAmt('')
  }

  return (
    <>
      <header className="top"><h1>Tabungan</h1>
        <button className="btn" onClick={() => setForm({ name: '', target: '', icon: ICONS[0] })}>+ Target</button></header>
      {!state.goals.length && <p className="empty">Belum ada target. Buat satu, mis. Dana Darurat.</p>}
      {state.goals.map((g) => {
        const pct = g.target ? g.saved / g.target : 0
        return (
          <section className="card goal" key={g.id}>
            <Ring value={pct} size={84} stroke={9}><b>{Math.round(pct * 100)}%</b></Ring>
            <div className="grow">
              <b>{g.icon} {g.name}</b>
              <small>{rp(g.saved, true)} dari {rp(g.target, true)}</small>
              <div className="acts">
                <button className="pill" onClick={() => setFund(g.id)}>Setor / tarik</button>
                <button className="pill" onClick={() => dispatch({ type: 'goal-remove', id: g.id })}>Hapus</button>
              </div>
            </div>
          </section>
        )
      })}

      {form && (
        <div className="scrim" onClick={() => setForm(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="grab" /><h2>Target baru</h2>
            <div className="icons">{ICONS.map((i) => (
              <button key={i} className={form.icon === i ? 'on' : ''} onClick={() => setForm({ ...form, icon: i })}>{i}</button>))}
            </div>
            <input className="inp" autoFocus placeholder="Nama target" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="inp" inputMode="numeric" placeholder="Target (Rp)" value={form.target}
              onChange={(e) => setForm({ ...form, target: e.target.value.replace(/\D/g, '') })} />
            <button className="btn" onClick={addGoal}>Buat</button>
          </div>
        </div>
      )}
      {fund && (
        <div className="scrim" onClick={() => setFund(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="grab" /><h2>Setor / tarik</h2>
            <input className="inp big" autoFocus inputMode="numeric" placeholder="Nominal (Rp)" value={amt}
              onChange={(e) => setAmt(e.target.value.replace(/\D/g, ''))} />
            <div className="seg"><button onClick={() => doFund(1)}>Setor</button><button onClick={() => doFund(-1)}>Tarik</button></div>
          </div>
        </div>
      )}
    </>
  )
}
