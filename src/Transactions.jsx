import React, { useMemo, useState } from 'react'
import { catInfo, rp, dayLabel } from './logic'

const PAGE = 40 // jumlah hari per halaman, supaya riwayat bertahun-tahun tetap ringan

export default function Transactions({ state, dispatch, notify }) {
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [shown, setShown] = useState(PAGE)
  const remove = (t) => {
    dispatch({ type: 'remove', id: t.id })
    notify?.(`🗑️ "${t.note}" dihapus`, () => dispatch({ type: 'restore', tx: t }))
  }
  const { groups, total, count } = useMemo(() => {
    const term = q.trim().toLowerCase()
    const list = state.transactions
      .filter((t) => filter === 'all' || t.type === filter)
      .filter((t) => !term || t.note.toLowerCase().includes(term) || catInfo(t.type, t.cat).label.toLowerCase().includes(term) || t.date.includes(term))
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : -1))
    const map = new Map()
    list.forEach((t) => map.set(t.date, [...(map.get(t.date) || []), t]))
    return { groups: [...map.entries()], count: list.length, total: list.reduce((s, t) => s + (t.type === 'expense' ? -t.amount : t.amount), 0) }
  }, [state.transactions, filter, q])

  return (
    <>
      <header className="top"><div><small>{state.transactions.length} transaksi tercatat</small><h1>Transaksi</h1></div></header>
      <div className="search">
        <span>🔍</span>
        <input className="inp" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE) }} placeholder='Cari "kopi", "transport", "2025-07"…' />
        {q && <button className="x" aria-label="Hapus pencarian" onClick={() => setQ('')}>×</button>}
      </div>
      <div className="seg">
        {[['all', 'Semua'], ['expense', 'Keluar'], ['income', 'Masuk']].map(([id, l]) => (
          <button key={id} className={filter === id ? 'on' : ''} onClick={() => { setFilter(id); setShown(PAGE) }}>{l}</button>
        ))}
      </div>
      {q && <small className="found pop">{count} hasil · total {rp(total, true)}</small>}
      {!groups.length && <p className="empty">{q ? 'Tidak ada yang cocok.' : 'Belum ada transaksi. Tekan + untuk mencatat.'}</p>}
      {groups.slice(0, shown).map(([date, items]) => (
        <section key={date}>
          <div className="row"><small>{dayLabel(date)}{date.slice(0, 4) !== String(new Date().getFullYear()) && ' ' + date.slice(0, 4)}</small>
            <small>{rp(items.reduce((s, t) => s + (t.type === 'expense' ? -t.amount : t.amount), 0), true)}</small></div>
          <div className="list">
            {items.map((t) => {
              const c = catInfo(t.type, t.cat)
              return (
                <div className="tx" key={t.id}>
                  <span className="dot" style={{ background: c.color + '33' }}>{c.icon}</span>
                  <div className="grow"><b>{t.note}</b><small>{c.label}</small></div>
                  <b className={t.type === 'income' ? 'pos' : ''}>{t.type === 'income' ? '+' : '-'}{rp(t.amount, true)}</b>
                  <button className="x" aria-label="Hapus" onClick={() => remove(t)}>×</button>
                </div>
              )
            })}
          </div>
        </section>
      ))}
      {groups.length > shown && <button className="btn ghost" onClick={() => setShown((s) => s + PAGE)}>Tampilkan lebih lama ({groups.length - shown} hari lagi)</button>}
    </>
  )
}
