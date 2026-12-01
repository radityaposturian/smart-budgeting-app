import React, { useMemo, useState } from 'react'
import { catInfo, rp, dayLabel } from './logic'

export default function Transactions({ state, dispatch }) {
  const [filter, setFilter] = useState('all')
  const groups = useMemo(() => {
    const list = state.transactions
      .filter((t) => filter === 'all' || t.type === filter)
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : -1))
    const map = new Map()
    list.forEach((t) => map.set(t.date, [...(map.get(t.date) || []), t]))
    return [...map.entries()]
  }, [state.transactions, filter])

  return (
    <>
      <header className="top"><h1>Transaksi</h1></header>
      <div className="seg">
        {[['all', 'Semua'], ['expense', 'Keluar'], ['income', 'Masuk']].map(([id, l]) => (
          <button key={id} className={filter === id ? 'on' : ''} onClick={() => setFilter(id)}>{l}</button>
        ))}
      </div>
      {!groups.length && <p className="empty">Belum ada transaksi. Tekan + untuk mencatat.</p>}
      {groups.map(([date, items]) => (
        <section key={date}>
          <div className="row"><small>{dayLabel(date)}</small>
            <small>{rp(items.reduce((s, t) => s + (t.type === 'expense' ? -t.amount : t.amount), 0), true)}</small></div>
          <div className="list">
            {items.map((t) => {
              const c = catInfo(t.type, t.cat)
              return (
                <div className="tx" key={t.id}>
                  <span className="dot" style={{ background: c.color + '33' }}>{c.icon}</span>
                  <div className="grow"><b>{t.note}</b><small>{c.label}</small></div>
                  <b className={t.type === 'income' ? 'pos' : ''}>{t.type === 'income' ? '+' : '-'}{rp(t.amount, true)}</b>
                  <button className="x" aria-label="Hapus" onClick={() => dispatch({ type: 'remove', id: t.id })}>×</button>
                </div>
              )
            })}
          </div>
        </section>
      ))}
    </>
  )
}
